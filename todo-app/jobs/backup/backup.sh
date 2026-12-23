#!/usr/bin/env bash
set -e

if [ $URL ]
then
  pg_dump -v $URL > /usr/src/app/backup.sql

  curl -F ‘data=@/usr/src/app/backup.sql’ https://somewhere
fi