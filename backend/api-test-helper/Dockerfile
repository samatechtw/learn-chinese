FROM debian:13.8-slim AS prod

RUN apt-get update && apt-get install -y --no-install-recommends tini ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY --chmod=755 ./backend/target/release/api-test-helper /
WORKDIR /srv/learn
RUN install -d -o 65534 -g 65534 -m 700 logs
USER 65534:65534
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["/api-test-helper"]
