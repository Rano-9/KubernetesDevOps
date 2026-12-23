#!/bin/sh
set -eu

TODO_API_URL="${TODO_API_URL:-http://todo-backend-svc.project.svc.cluster.local:2345/todos}"

# Fetch a random Wikipedia article summary, then extract its title and URL.
wiki_summary=$(wget -qO- \
	--user-agent="MyRandomWikiScript/1.0" \
	"https://en.wikipedia.org/api/rest_v1/page/random/summary")
wiki_title=$(printf '%s' "$wiki_summary" | jq -er '.title')
wiki_url=$(printf '%s' "$wiki_summary" | jq -er '.content_urls.desktop.page')


# Encode the complete todo as form data so spaces and URL punctuation are safe.
todo="Read: ${wiki_title}  > ${wiki_url} "
todo_encoded=$(jq -rn --arg value "$todo" '$value | @uri')

wget -qO- \
	--post-data="todo=${todo_encoded}" \
	"${TODO_API_URL}"
