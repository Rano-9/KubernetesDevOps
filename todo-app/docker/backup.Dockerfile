FROM alpine:latest

RUN apk add --no-cache jq ca-certificates

RUN addgroup -S -g 1001 usergroup \
    && adduser -S -u 1001 user -G usergroup

USER user

WORKDIR /backup
COPY --chown=user:user jobs/backup/backup.sh ./backup.sh
RUN chmod +x backup.sh

ENTRYPOINT ["./backup.sh"]