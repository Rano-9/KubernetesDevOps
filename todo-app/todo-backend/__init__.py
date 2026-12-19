import atexit
import sys
import json

from os import environ, path

from flask import Flask, jsonify, render_template, request, send_from_directory
from flask_apscheduler.scheduler import BackgroundScheduler

SHARE_DIR = "/share"


def create_app(*args, **kwargs):
    app = Flask(__name__)
    from .db import postgres
    postgres.init_app(app)

    scheduler = BackgroundScheduler()

    if (
        (not app.debug or environ.get('WERZEUG_RUN_MAIN') == 'true')
        and 'init-db' not in sys.argv
    ):
        scheduler = BackgroundScheduler()

        from . import bg_services as background

        scheduler.add_job(func=background.run_once, trigger="date")
        scheduler.add_job(func=background.update_pic,
                          trigger="cron", minute="*/10")
        scheduler.start()

    @app.route("/")
    def index():
        return "HELLO"

    @app.route("/todos", methods=["GET", "POST"])
    def get_todos():
        conn = postgres.get_db()
        with conn.cursor() as curr:
            if request.method == "POST":
                todo = request.form.get("todo")
                if todo:
                    curr.execute(
                        'INSERT INTO Todos (todo) VALUES (%s)',
                        (todo,)
                    )
                    conn.commit()
            curr.execute('SELECT id, todo FROM Todos')
            rows = [dict(row) for row in curr.fetchall()]
        return (json.dumps(rows, indent=2), 200)

    @app.route("/share/<path:filename>")
    def shared_image(filename):
        return send_from_directory(SHARE_DIR, filename)

    if (
        (not app.debug or environ.get('WERZEUG_RUN_MAIN') == 'true')
        and 'init-db' not in sys.argv
    ):
        atexit.register(scheduler.shutdown)

    if __name__ == "__main__":
        app.run(host="127.0.0.1")

    return app
