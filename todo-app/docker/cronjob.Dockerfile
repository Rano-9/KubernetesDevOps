FROM alpine:latest

RUN apk add --no-cache jq ca-certificates

RUN addgroup -S -g 1001 usergroup \
    && adduser -S -u 1001 user -G usergroup

USER user

WORKDIR /cronjob
COPY --chown=user:user jobs/cronjob/cronjob.sh ./cronjob.sh
RUN chmod +x cronjob.sh

ENTRYPOINT ["./cronjob.sh"]