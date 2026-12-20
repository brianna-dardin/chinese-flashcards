import datetime
from flask import Flask, jsonify, abort, request
import pandas as pd
from urllib.parse import quote_plus
from sqlalchemy import create_engine, select, func
from sqlalchemy.schema import MetaData
from sqlalchemy.sql.expression import bindparam

app = Flask(__name__)
app.config["DEBUG"] = True

name = "root"
password = quote_plus("Bri33j2k@")
host_url = "localhost"
db_name = "chinese_flashcards"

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
        has_nulls = pd.to_datetime(df.eval(col), format='%d/%m/%Y', errors='coerce').isnull().any()
        if not has_nulls:
            df[col] = df.apply(lambda row: to_date_string(row[col]), axis=1)
    return df

def get_count(table):
    count_stmt = select(func.count()).select_from(table)
    conn = engine.connect()
    result = conn.execute(count_stmt)
    return str(result.scalar())

@app.route("/api/session/count", methods=["GET"])
def get_session_count():
    return get_count(sessions_table)

@app.route("/api/term/count", methods=["GET"])
def get_term_count():
    return get_count(terms_table)

@app.route("/api/session/page/<int:page>", methods=["GET"])
def get_sessions(page):
    if not isinstance(page, int):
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

@app.route("/api/term/page/<int:page>", methods=["GET"])
def get_terms(page):
    if not isinstance(page, int):
        abort(400, "Page must be an integer")

    offset = ITEM_PAGE_SIZE * (page-1)
    term_query = f"select * from terms limit {ITEM_PAGE_SIZE} offset {offset}"
    df = pd.read_sql(term_query, engine)

    term_ids = [str(x) for x in list(df["id"].unique())]
    query = "SELECT f.*, s.completed_date FROM flashcards f "
    query += "LEFT JOIN sessions s ON s.id = f.session_id "
    query += f"WHERE term_id in ({','.join(term_ids)})"
    card_df = pd.read_sql(query, engine)

    df = prepare_data(df, card_df, "term_id")
    df = process_session_dates(df, card_df)
    df = convert_date_columns(df)
    return df.to_json(orient="records", force_ascii=False)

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

    card_df = get_flash_cards("WHERE f.session_id = " + str(session_id), page, "f.new_level, f.original_level, t.created_date")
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