import psycopg2
from psycopg2.extras import RealDictCursor
from os import environ
import click
from flask import current_app, g

DEFAULT_DB = "postgres-svc"


def get_db():
    if 'db' not in g:
        db_host = current_app.config.get("DATABASE") or environ.get(
            "DATABASE_PATH") or DEFAULT_DB
        g.db = psycopg2.connect(database='TODO-DB',
                                user='postgres',
                                password=environ.get('POSTGRES_PASSWORD'),
                                host=db_host,
                                cursor_factory=RealDictCursor)

    return g.db


def close_db(e=None):
    db = g.pop('db', None)

    if db is not None:
        db.close()


def init_db():
    db = get_db()

    with current_app.open_resource('db/schema.sql') as f:
        with db:
            with db.cursor() as cursor:
                cursor.execute(f.read().decode('utf8'))


@click.command('init-db')
def init_db_command():
    """Clear the existing data and create new tables."""
    init_db()
    click.echo('Initialized the database.')

@click.command('flush-db')
def flush_db_command():
    """Clear the existing data and create new tables."""
    db = get_db()
    with db.cursor() as curr:
        curr.execute('DROP TABLE todos')
    init_db()
    click.echo('Initialized the database.')




def init_app(app):
    app.teardown_appcontext(close_db)
    app.cli.add_command(init_db_command)
    app.cli.add_command(flush_db_command)

