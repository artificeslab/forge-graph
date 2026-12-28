FROM alpine:3.22
RUN apk add --no-cache curl && adduser -D -H graph && install -d -o graph /data
COPY --chown=graph forge-graph /app/forge-graph
COPY --chown=graph site /app/site
USER graph
ENV DATA=/data
VOLUME /data
EXPOSE 8080
ENTRYPOINT ["/app/forge-graph"]
