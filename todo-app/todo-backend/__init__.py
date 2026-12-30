import atexit
import sys
import json
import psycopg2

from threading import Lock
from os import environ, path

from flask import Flask, jsonify, render_template, request, send_from_directory
from flask_apscheduler.scheduler import BackgroundScheduler

SHARE_DIR = "/share"
_thread_lock = Lock()
_TOGGLE = True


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

    @app.post("/toggle")
    def toggle():
        print("Got toggle", flush=True)
        global _TOGGLE
        with _thread_lock:
            _TOGGLE = not _TOGGLE
        return (jsonify({"state": _TOGGLE}), 200)

    @app.route("/healthz")
    def healthz():
        print("Got healthz", flush=True)

        with _thread_lock:
            toggle_is_on = _TOGGLE

        print(f"TOGGLE IS {toggle_is_on}", flush=True)

        if not toggle_is_on:
            return (jsonify({"state": _TOGGLE}), 500)
        conn = postgres.get_db()
        try:
            with conn.cursor() as curr:
                curr.execute('SELECT 1')
        except psycopg2.OperationalError:
            return (jsonify({"state": _TOGGLE}), 500)
        return (jsonify({"state": _TOGGLE}), 200)

    @app.route("/todos", methods=["GET", "POST", "PUT"])
    def get_todos():
        conn = postgres.get_db()
        if request.method == "PUT":
            print(f"PUT request from {request.remote_addr}", flush=True)
            todo = request.json
            if todo and isinstance(todo["id"],int) and isinstance(todo["done"],bool):
                with conn.cursor() as curr:
                    curr.execute(
                        'UPDATE Todos set done= %s WHERE id = %s',
                        (todo["done"],todo["id"])
                    )
                    if curr.rowcount == 0:
                        conn.rollback()
                        return (jsonify({"error": "Todo not found"}), 404)
                conn.commit()
        if request.method == "POST":
            print(f"POST request from {request.remote_addr}", flush=True)
            todo = request.form.get("todo")
            if todo:
                if len(todo) > 140:
                    print("ERROR: TODO longer than 140 characters", flush=True)
                    print(
                        f"ERROR: tried to add following TODO {str(todo)[:140]}")
                    return ("TODO longer than 140 characters", 413)
                with conn.cursor() as curr:
                    curr.execute(
                        'INSERT INTO Todos (todo) VALUES (%s)',
                        (todo,)
                    )
                    conn.commit()
                print("Added todo")
                print(str(todo))
        with conn.cursor() as curr:
            curr.execute('SELECT id, todo, done FROM Todos ORDER BY id ASC')
            rows = [dict(row) for row in curr.fetchall()]
            print(rows, flush=True)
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
