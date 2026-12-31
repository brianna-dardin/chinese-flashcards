# Chinese Flashcards

This project is the successor to my original Chinese Flashcards project, [sfdc-flashcard-app](https://github.com/brianna-dardin/sfdc-flashcard-app). At the time, I was most comfortable with the Salesforce platform, which is why I chose to build it there. I did use the project as is for awhile, but I kept running into Salesforce's data limits and I got tired of creating new developer accounts (and I definitely wasn't going to pay for it!). I eventually ended up migrating the data into a MySQL database and wrote Python Flask APIs, but I kept the UI in Salesforce - I just updated it to pull data from the API instead. I used this blended version of the project for years but I recently decided it was time to convert the UI into a React app!

### How It Works

This flashcard app works basically the same way as the original project. It's based on the Spaced Repetition concept for learning new words in which each word reviewed gets put into buckets, and every time you successfully remember a word, it gets moved into a higher bucket, so you are shown the word less and less frequently over time, until eventually you've "mastered" the word and no longer see it.

This app employs a simple implementation of the concept as laid out in [Nicky Case's explanation of the concept](https://ncase.me/remember/). In this app, these buckets are called levels, and go from 1 (new vocab) to 8 (mastered). Each flashcard session pulls all of the cards of that day's level. In contrast to the original project, you have the option of pulling either level 1 or level 8 terms. This is because I found over time that I would begin to forget terms that I had previously mastered. This way you have the option to either learn new terms or review old ones.

### Resources

I followed [Miguel Grinberg's tutorial](https://blog.miguelgrinberg.com/post/create-a-react-flask-project-in-2025) on how to create a React + Flask project using Vite. The main React modules I used were React Router, React Bootstrap, and Recharts. On the back-end, I mainly used pandas and SQLAlchemy.

I did not use AI in any capacity while developing this project. I'm not against the use of AI in coding, but for me coding is fun, I enjoy the process, it's why I became a developer in the first place! Using AI to code is like outsourcing the fun to me.
 
### Setup

After cloning the repo, use the [sql/schema.sql](https://github.com/brianna-dardin/chinese-flashcards/blob/main/sql/schema.sql) file to create the MySQL database in your preferred method. Then:

    cd react-with-flask
    npm install
This should take care of everything needed for the React front-end.

Setting up the Flask back-end is a little more complicated. First, use the [api/template.env](https://github.com/brianna-dardin/chinese-flashcards/blob/main/react-with-flask/api/template.env) file as a base for your .env file but with your database login credentials. Then:

    cd api
    python -m venv venv
If you're using Windows then run

    venv\Scripts\activate
Otherwise run

    source venv/bin/activate
Finally:

    pip install -r requirements.txt
    cd ..
    npm run start
The last line is a script I included using [concurrently](https://www.npmjs.com/package/concurrently) so that I could run both without having to have separate command line windows. Then navigate to http://localhost:5173/ and you should see the site.

If you made it this far, thank you very much for your interest! If you have any questions or comments, please feel free to reach out to me at any time!