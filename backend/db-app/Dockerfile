FROM debian:13.8-slim AS prod

RUN apt-get update && apt-get install -y --no-install-recommends tini ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/backend/db-app/

COPY backend/db-app/migrations ./migrations/
COPY --chmod=755 ./backend/target/release/db-app ./

USER 65534:65534
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD [ "./db-app" ]
