import os
from dotenv import load_dotenv
from urllib.parse import quote_plus

import datetime
from dateutil.tz import gettz

import pandas as pd
from sqlalchemy import create_engine, select, func
from sqlalchemy.schema import MetaData
from sqlalchemy.sql.expression import bindparam

from flask import Flask, jsonify, abort, request

app = Flask(__name__)
app.config["DEBUG"] = True

load_dotenv()

name = os.environ["DB_USER"]
password = quote_plus(os.environ["DB_PASSWORD"])
host_url = os.environ["DB_HOST"]
db_name = os.environ["DB_NAME"]

engine = create_engine(f'mysql://{name}:{password}@{host_url}/{db_name}?charset=utf8', pool_timeout=20, pool_recycle=299)
meta_data = MetaData(schema=db_name)
meta_data.reflect(bind=engine)

terms_table = meta_data.tables[f'{db_name}.terms']
sessions_table = meta_data.tables[f'{db_name}.sessions']
flashcards_table = meta_data.tables[f'{db_name}.flashcards']

ITEM_PAGE_SIZE = 100
CARD_PAGE_SIZE = 10

@app.errorhandler(400)
def custom400(error):
    response = jsonify({'message': error.description})

def calc_percentage(row, col):
    if row["total_cards"] and row[col]:
        return float(row[col]) / float(row["total_cards"])
    else:
        return 0

def prepare_data(df, card_df, parent_id):
    totals = pd.pivot_table(card_df, values='id', index=[parent_id], columns=[], aggfunc={"id": pd.Series.nunique}, dropna=False, fill_value=0)
    correct = pd.pivot_table(card_df[card_df['number_incorrect'] == 0], values='id', index=[parent_id], columns=[], aggfunc={"id": pd.Series.nunique}, dropna=False, fill_value=0)
    incorrect = pd.pivot_table(card_df[card_df['number_incorrect'] > 0], values='id', index=[parent_id], columns=[], aggfunc={"id": pd.Series.nunique}, dropna=False, fill_value=0)

    totals = totals.rename(columns={'id': 'total_cards'})
    correct = correct.rename(columns={'id': 'total_correct'})
    incorrect = incorrect.rename(columns={'id': 'total_incorrect'})

    all_data = pd.merge(df, totals, how="left", left_on="id", right_on=parent_id)
    all_data = pd.merge(all_data, correct, how="left", left_on="id", right_on=parent_id)
    all_data = pd.merge(all_data, incorrect, how="left", left_on="id", right_on=parent_id)

    all_data["percent_correct"] = all_data.apply(lambda row: calc_percentage(row, 'total_correct'), axis=1)
    all_data["percent_incorrect"] = all_data.apply(lambda row: calc_percentage(row, 'total_incorrect'), axis=1)

    col_list = ['total_cards', 'total_correct', 'total_incorrect', "percent_correct", "percent_incorrect"]
    for col in col_list:
        all_data[col] = all_data[col].fillna(0)

    return all_data

def process_session_dates(df, card_df):
    parent_id = "term_id"
    column = "completed_date"

    first = pd.pivot_table(card_df, values=column, index=[parent_id], columns=[], aggfunc={column: pd.Series.min}, dropna=False, fill_value=None)
    last = pd.pivot_table(card_df, values=column, index=[parent_id], columns=[], aggfunc={column: pd.Series.max}, dropna=False, fill_value=None)

    first = first.rename(columns={column: 'first_session_date'})
    last = last.rename(columns={column: 'last_session_date'})

    df = pd.merge(df, first, how="left", left_on="id", right_on=parent_id)
    df = pd.merge(df, last, how="left", left_on="id", right_on=parent_id)
    return df

def to_date_string(date):
    if isinstance(date, datetime.datetime):
        return date.strftime("%D %r")
    if isinstance(date, datetime.date):
        return date.strftime("%D")
    return None

def convert_date_columns(df):
    for col in df.columns.to_list():
        has_nulls = pd.to_datetime(df[col].dropna(), format='%d/%m/%Y', errors='coerce').isnull().any()
        if not has_nulls:
            df[col] = df.apply(lambda row: to_date_string(row[col]), axis=1)
    return df

def get_term_where_clause(search_term):
    where_clause = ""
    if search_term:
        search_cols = ["pinyin", "characters", "traditional", "english"]
        where_list = []
        for col in search_cols:
            where_list.append(f"{col} like '%%{search_term}%%'")
        where_clause += f" where {' or '.join(where_list)}"
    return where_clause

@app.route("/api/session/count", methods=["GET"])
def get_session_count():
    count_stmt = select(func.count()).select_from(sessions_table)
    conn = engine.connect()
    result = conn.execute(count_stmt)
    return str(result.scalar())

@app.route("/api/term/count", methods=["GET"])
def get_term_count():
    term_query = "select count(*) as total from terms"
    search_term = request.args.get('q', "")
    term_query += get_term_where_clause(search_term)
    df = pd.read_sql(term_query, engine)
    if len(df) > 0:
        return str(df.iloc[0]["total"])
    else:
        return "0"

@app.route("/api/session", methods=["GET"])
def get_sessions():
    try:
        page = int(request.args.get('page', "1"))
    except:
        abort(400, "Page must be an integer")

    offset = ITEM_PAGE_SIZE * (page-1)
    sess_query = f"select * from sessions limit {ITEM_PAGE_SIZE} offset {offset}"
    df = pd.read_sql(sess_query, engine)

    sess_ids = [str(x) for x in list(df["id"].unique())]
    flash_query = f"select * from flashcards where session_id in ({','.join(sess_ids)})"
    card_df = pd.read_sql(flash_query, engine)

    df = prepare_data(df, card_df, "session_id")
    df = convert_date_columns(df)
    return df.to_json(orient="records", force_ascii=False)

@app.route("/api/term", methods=["GET"])
def get_terms():
    try:
        page = int(request.args.get('page', "1"))
    except:
        abort(400, "Page must be an integer")

    term_query = f"select * from terms"
    search_term = request.args.get('q', "")
    term_query += get_term_where_clause(search_term)

    offset = ITEM_PAGE_SIZE * (page-1)
    term_query += f" limit {ITEM_PAGE_SIZE} offset {offset}"
    df = pd.read_sql(term_query, engine)

    if len(df) > 0:
        term_ids = [str(x) for x in list(df["id"].unique())]
        query = "SELECT f.*, s.completed_date FROM flashcards f "
        query += "LEFT JOIN sessions s ON s.id = f.session_id "
        query += f"WHERE term_id in ({','.join(term_ids)})"
        card_df = pd.read_sql(query, engine)

        df = prepare_data(df, card_df, "term_id")
        df = process_session_dates(df, card_df)
        df = convert_date_columns(df)
        return df.to_json(orient="records", force_ascii=False)
    else:
        return "[]"

def get_flash_cards(where_clause, page=0, order_by=None):
    term_cols = ['t.characters', 't.traditional', 't.english', 't.pinyin', 't.sound_url',
       't.active', 't.current_level', 't.previous_level', 't.level_updated_date',
       't.created_date']
    
    query = "SELECT f.*, s.completed_date, " + ",".join(term_cols) + " FROM flashcards f "
    query += "LEFT JOIN sessions s ON s.id = f.session_id "
    query += "LEFT JOIN terms t ON t.id = f.term_id "
    query += where_clause

    if order_by:
        query += f" ORDER BY {order_by}"

    if page > 0:
        offset = CARD_PAGE_SIZE * (page-1)
        query += f" LIMIT {CARD_PAGE_SIZE} OFFSET {offset}"

    return pd.read_sql(query, engine)

@app.route("/api/session/<int:session_id>/flashcards/<int:page>", methods=["GET"])
def get_session_flashcards(session_id, page):
    if not isinstance(session_id, int):
        abort(400, "Session ID must be an integer")

    if not isinstance(page, int):
        abort(400, "Page must be an integer")

    df = pd.read_sql("select * from sessions where id = " + str(session_id), engine)
    if len(df) != 1:
        abort(400, "Session ID does not exist")

    card_df = get_flash_cards("WHERE f.session_id = " + str(session_id), page, "f.number_incorrect desc, f.original_level, f.new_level, t.created_date")
    card_df = convert_date_columns(card_df)
    return card_df.to_json(orient="records", force_ascii=False)

@app.route("/api/session/<int:session_id>", methods=["GET"])
def get_this_session(session_id):
    if not isinstance(session_id, int):
        abort(400, "Session ID must be an integer")

    df = pd.read_sql("select * from sessions where id = " + str(session_id), engine)
    if len(df) != 1:
        abort(400, "Session ID does not exist")

    card_df = get_flash_cards("WHERE f.session_id = " + str(session_id), 0)
    df = prepare_data(df, card_df, "session_id")
    df = convert_date_columns(df)
    return df.to_json(orient="records", force_ascii=False)

@app.route("/api/term/<int:term_id>/flashcards/<int:page>", methods=["GET"])
def get_term_flashcards(term_id, page):
    if not isinstance(term_id, int):
        abort(400, "Term ID must be an integer")

    if not isinstance(page, int):
        abort(400, "Page must be an integer")

    df = pd.read_sql("select * from terms where id = " + str(term_id), engine)
    if len(df) != 1:
        abort(400, "Term ID does not exist")

    card_df = get_flash_cards("WHERE f.term_id = " + str(term_id), page, "s.completed_date")
    card_df = convert_date_columns(card_df)
    return card_df.to_json(orient="records", force_ascii=False)

@app.route("/api/term/<int:term_id>", methods=["GET"])
def get_this_term(term_id):
    if not isinstance(term_id, int):
        abort(400, "Term ID must be an integer")

    df = pd.read_sql("select * from terms where id = " + str(term_id), engine)
    if len(df) != 1:
        abort(400, "Term ID does not exist")

    card_df = get_flash_cards("WHERE f.term_id = " + str(term_id), 0)
    df = prepare_data(df, card_df, "term_id")
    df = process_session_dates(df, card_df)
    df = convert_date_columns(df)

    return df.to_json(orient="records", force_ascii=False)

def get_today():
    tz_info = gettz('America/Los_Angeles')
    return datetime.datetime.now(tz_info)

def get_next_session_data():
    session_query = "select * from sessions where completed_date is not null "
    session_query += "order by completed_date desc limit 1"
    last_sess_df = pd.read_sql(session_query, engine)

    today = get_today().date()

    last_sess = last_sess_df.iloc[0]
    sess_num = last_sess['session_number']
    completed_date = last_sess['completed_date']
    if today >= completed_date:
        sess_num += 1

    if sess_num % 2 > 0:
        next_level = "2"
    if (sess_num - 2) % 4 == 0:
        next_level = "3"
    if (sess_num - 4) % 8 == 0:
        next_level = "4"
    if (sess_num - 8) % 16 == 0:
        next_level = "5"
    if sess_num % 32 == 0:
        next_level = "6"
    if sess_num % 16 == 0 and (sess_num / 16) % 2 > 0:
        next_level = "7"

    return { "sess_num" : sess_num, "next_level" : next_level, "last_completed_date" : completed_date, "today" : today }

def get_term_agg_levels(where_clause=None):
    today_str = get_today().strftime("%Y-%m-%d")

    term_query = "select current_level, count(*) as total from terms"
    if where_clause:
        term_query += f" where {where_clause}"
    term_query += " group by current_level"
    term_agg_df = pd.read_sql(term_query, engine)

    level_dict = {}
    for i, row in term_agg_df.iterrows():
        level_dict[row["current_level"]] = row["total"]
    return level_dict

@app.route("/api/session/levels", methods=["GET"])
def prepare_new_session():
    next_session_dict = get_next_session_data()

    level_list = ["1"]
    if next_session_dict["next_level"] and next_session_dict["today"] > next_session_dict["last_completed_date"]:
        level_list.extend([next_session_dict["next_level"], "8"])
    else:
        level_list.append("8")

    today_str = get_today().strftime("%Y-%m-%d")
    term_query = "(level_updated_date is null or level_updated_date < '{}') ".format(today_str)
    term_query += f"and current_level in ({','.join(level_list)}) and active = 1"
    level_dict = get_term_agg_levels(term_query)

    return jsonify(level_dict)

@app.route("/api/session/new", methods=["POST"])
def create_new_session():
    if not request.json or not 'level_drawn' in request.json or not 'number_new_cards' in request.json:
        abort(400, "Some required data is missing. Please fill all required fields and try again.")

    level_drawn = ""
    if not isinstance(request.json['level_drawn'], str):
        level_drawn = str(request.json['level_drawn'])
    else:
        level_drawn = request.json['level_drawn']

    next_session_dict = get_next_session_data()

    level_list = []
    if level_drawn == "1":
        level_list.append("1")
    if next_session_dict["next_level"] and next_session_dict["today"] > next_session_dict["last_completed_date"]:
        level_list.append(next_session_dict["next_level"])

    if len(level_list) > 0:
        term_query = "select * from terms where current_level in ("
        term_query += ",".join(level_list) + ") "
        term_query += "and active = 1 "
        term_query += "order by current_level asc, created_date asc"
        term_df = pd.read_sql(term_query, engine)
    else:
        term_df = []

    retired_query = "select * from terms where current_level = 8 "
    retired_query += "and active = 1 "
    retired_query += "order by level_updated_date asc, created_date asc"
    retired_df = pd.read_sql(retired_query, engine)

    if len(term_df) > 0 or (level_drawn == "8" and len(retired_df) > 0):
        if not request.json['number_new_cards']:
            number_new_cards = 0
        elif not isinstance(request.json['number_new_cards'], int):
            number_new_cards = int(request.json['number_new_cards'])
        else:
            number_new_cards = request.json['number_new_cards']

        session_levels = []
        if len(level_list) > 0:
            session_levels.extend(level_list)
        if level_drawn == "8":
            session_levels.append("8")
        levels = ";".join(session_levels)

        sess_dict = {
            'number_new_cards' : number_new_cards,
            'session_number' : next_session_dict['sess_num'],
            'levels' : levels
        }

        ins_sess = sessions_table.insert().values(sess_dict)
        conn = engine.connect()
        sess_result = conn.execute(ins_sess)
        conn.commit()

        if sess_result.rowcount != 1:
            abort(500, "Session insert failed")

        session_id = sess_result.inserted_primary_key[0]

        card_list = []

        if level_drawn == "8":
            for i, row in retired_df.iterrows():
                if len(card_list) == number_new_cards:
                    break

                card_dict = {
                    "term_id" : row["id"],
                    "session_id" : session_id,
                    "original_level" : row["current_level"],
                    "number_incorrect" : 0,
                }
                card_list.append(card_dict)

        if len(term_df) > 0:
            for level in level_list:
                this_list = []
                this_df = term_df.loc[term_df['current_level'] == level]

                for i, row in this_df.iterrows():
                    if level == "1" and len(this_list) == number_new_cards:
                        break

                    card_dict = {
                        "term_id" : row["id"],
                        "session_id" : session_id,
                        "original_level" : row["current_level"],
                        "number_incorrect" : 0,
                    }
                    this_list.append(card_dict)

                card_list.extend(this_list)

        ins_cards = flashcards_table.insert().values(card_list)
        card_result = conn.execute(ins_cards)
        conn.commit()

        if card_result.rowcount != len(card_list):
            abort(500, "Flashcard insert failed")

        return jsonify({ "session_id" : session_id })
    else:
        abort(500, "No cards are available")

@app.route("/api/session/<int:session_id>/edit", methods=["POST"])
def edit_this_session(session_id):
    if not isinstance(session_id, int):
        abort(400, "Session ID must be an integer")

    if not request.json or len(request.json) == 0:
        abort(400, "The flashcard data is missing. Please add the flashcards to the request and try again.")

    today = get_today()
    today_str = today.strftime("%Y-%m-%d")

    sess_dict = {
        "id" : session_id,
        "completed_date" : today_str
    }

    update_sess = sessions_table.update().where(sessions_table.c.id == session_id).values(sess_dict)
    conn = engine.connect()
    sess_result = conn.execute(update_sess)
    conn.commit()

    if sess_result.rowcount != 1:
        abort(500, "Session update failed")

    card_update_list = []
    term_update_list = []

    for card in request.json:
        number_incorrect = 0
        if card["number_incorrect"] is not None:
            if not isinstance(card["number_incorrect"], int):
                number_incorrect = int(card["number_incorrect"])
            else:
                number_incorrect = card["number_incorrect"]

        card_update_list.append({
            "fid" : card["id"],
            "new_level" : card["new_level"],
            "number_incorrect" : number_incorrect
        })

        term_update_list.append({
            "tid" : card["term_id"],
            "current_level" : card["new_level"],
            "previous_level" : card["original_level"],
            "level_updated_date" : today_str
        })

    card_stmt = flashcards_table.update().\
    where(flashcards_table.c.id == bindparam('fid')).\
    values({
        'new_level': bindparam('new_level'),
        'number_incorrect': bindparam('number_incorrect')
    })
    card_result = conn.execute(card_stmt, card_update_list)
    conn.commit()

    if card_result.rowcount != len(card_update_list):
        abort(500, "Flashcard update failed")

    term_stmt = terms_table.update().\
    where(terms_table.c.id == bindparam('tid')).\
    values({
        'current_level': bindparam('current_level'),
        'previous_level': bindparam('previous_level'),
        'level_updated_date': bindparam('level_updated_date'),
    })
    term_result = conn.execute(term_stmt, term_update_list)
    conn.commit()

    if term_result.rowcount != len(term_update_list):
        abort(500, "Term update failed")

    return get_this_session(session_id)

pin_yin_dict = {
    "ā": {"plain": "a", "tone": "1"},
    "ē": {"plain": "e", "tone": "1"},
    "ī": {"plain": "i", "tone": "1"},
    "ō": {"plain": "o", "tone": "1"},
    "ū": {"plain": "u", "tone": "1"},
    "ǖ": {"plain": "v", "tone": "1"},
    "á": {"plain": "a", "tone": "2"},
    "é": {"plain": "e", "tone": "2"},
    "í": {"plain": "i", "tone": "2"},
    "ó": {"plain": "o", "tone": "2"},
    "ú": {"plain": "u", "tone": "2"},
    "ǘ": {"plain": "v", "tone": "2"},
    "ǎ": {"plain": "a", "tone": "3"},
    "ě": {"plain": "e", "tone": "3"},
    "ǐ": {"plain": "i", "tone": "3"},
    "ǒ": {"plain": "o", "tone": "3"},
    "ǔ": {"plain": "u", "tone": "3"},
    "ǚ": {"plain": "v", "tone": "3"},
    "à": {"plain": "a", "tone": "4"},
    "è": {"plain": "e", "tone": "4"},
    "ì": {"plain": "i", "tone": "4"},
    "ò": {"plain": "o", "tone": "4"},
    "ù": {"plain": "u", "tone": "4"},
    "ǜ": {"plain": "v", "tone": "4"},
}

def generate_sound_url(pinyin):
    pin_yin_list = pinyin.casefold().split(" ")
    new_pin_yin = ""
    for pin_yin in pin_yin_list:
        this_pin_yin = ""
        for letter in pin_yin:
            if letter in pin_yin_dict.keys():
                this_pin_yin += pin_yin.replace(letter, pin_yin_dict[letter]["plain"])
                this_pin_yin += pin_yin_dict[letter]["tone"]
                break
        if len(this_pin_yin) == 0:
            this_pin_yin += pin_yin + "5"
        new_pin_yin += this_pin_yin
    if len(new_pin_yin) > 0:
        return f"https://dictionary.writtenchinese.com/sounds/{new_pin_yin}.mp3"
    else:
        return None

@app.route("/api/term/new", methods=["POST"])
def create_new_term():
    if not request.json or not 'characters' in request.json or not 'pinyin' in request.json\
            or not 'english' in request.json:
        abort(400, "Some required data is missing. Please fill all required fields and try again.")

    term_dict = request.json
    term_dict['current_level'] = '1'
    term_dict['active'] = 1
    term_dict['sound_url'] = generate_sound_url(term_dict['pinyin'])

    today = get_today()
    date_string = today.isoformat(sep=' ')
    term_dict['created_date'] = date_string.split(".")[0]

    ins = terms_table.insert().values(term_dict)
    conn = engine.connect()
    result = conn.execute(ins)
    conn.commit()

    if result.rowcount != 1:
        abort(500, "Term insert failed")

    term_dict["id"] = result.inserted_primary_key[0]
    return jsonify(term_dict)

@app.route("/api/term/levels", methods=["GET"])
def get_term_levels():
    next_session_dict = get_next_session_data()

    active_query = "active = 1"
    active_levels = get_term_agg_levels(active_query)
    for i in range(1,9):
        if str(i) not in active_levels.keys():
            active_levels[str(i)] = 0

    inactive_query = "active = 0"
    inactive_levels = get_term_agg_levels(inactive_query)

    term_query = "select created_date from terms order by created_date desc limit 1"
    term_df = pd.read_sql(term_query, engine)

    return jsonify({
        "next_session_level" : next_session_dict["next_level"],
        "last_session_date" : next_session_dict["last_completed_date"],
        "active_levels" : active_levels,
        "inactive_terms" : inactive_levels["8"],
        "last_term_date" : term_df.iloc[0]["created_date"].strftime("%D %r")
    })

@app.route("/api/session/incorrect", methods=["GET"])
def get_session_incorrect_stats():
    query = """
    SELECT Extract(YEAR FROM s.completed_date) as completed_year, 
    Extract(MONTH FROM s.completed_date) as completed_month, 
    SUM(f.number_incorrect) as total_incorrect,
    COUNT(f.id) as total_cards
    FROM flashcards f
    LEFT JOIN sessions s ON s.id = f.session_id
    WHERE s.completed_date != ''
    GROUP BY completed_year, completed_month
    """
    df = pd.read_sql(query, engine)

    df["month_year"] = df.apply(lambda row: f"{str(int(row['completed_month']))}/{str(int(row['completed_year']))}", axis=1)
    df["percent_incorrect"] = df.apply(lambda row: round((row["total_incorrect"] / row["total_cards"]) * 100, 2), axis=1)
    return df.to_json(orient="records", force_ascii=False)