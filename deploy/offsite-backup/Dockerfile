# Nightly encrypted copy of the database and uploaded photos to storage outside the server.
# Based on the same PostgreSQL image as the database, so the dump tool always matches it.
FROM restic/restic:0.20.0 AS restic

FROM postgres:17-alpine
COPY --from=restic /usr/bin/restic /usr/local/bin/restic
COPY --chmod=755 offsite.sh /usr/local/bin/offsite
# This container is never a database server: drop that image's start-up and stop behaviour.
ENTRYPOINT []
STOPSIGNAL SIGTERM
CMD ["offsite", "schedule"]
