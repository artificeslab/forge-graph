FROM alpine:3.22
# amd64 or arm64, each in a folder with its name.
ARG TARGETARCH
RUN apk add --no-cache curl && adduser -D -H graph && install -d -o graph /data
COPY --chown=graph $TARGETARCH/forge-graph /app/forge-graph
COPY --chown=graph $TARGETARCH/site /app/site
USER graph
ENV DATA=/data
VOLUME /data
EXPOSE 8080
ENTRYPOINT ["/app/forge-graph", "serve"]
