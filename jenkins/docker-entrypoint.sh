#!/bin/bash
set -e

# When the host Docker socket is mounted into this container, it is owned by
# root:<socket-gid> on the host. The jenkins user inside the container needs
# to be a member of that socket's group (numeric GID) to talk to the Docker
# daemon. Match by numeric GID rather than group name: the container already
# has a "docker" group with a different GID (102 from the docker.io package),
# so adding jenkins to "docker" does not grant access when the socket's GID
# is something else (e.g. 0 root on Docker Desktop).
if [ -S /var/run/docker.sock ]; then
    SOCKET_GID="$(stat -c '%g' /var/run/docker.sock)"

    # Name of the group that already owns the socket's GID, if any.
    SOCKET_GROUP="$(getent group "$SOCKET_GID" | cut -d: -f1 || true)"

    if [ -z "$SOCKET_GROUP" ]; then
        # No group with this GID yet: create one named after the socket's
        # group name if possible, otherwise fall back to "dockersock".
        SOCKET_GROUP_NAME="$(stat -c '%G' /var/run/docker.sock)"
        if getent group "$SOCKET_GROUP_NAME" >/dev/null 2>&1; then
            SOCKET_GROUP_NAME="dockersock"
        fi
        groupadd -g "$SOCKET_GID" "$SOCKET_GROUP_NAME"
        SOCKET_GROUP="$SOCKET_GROUP_NAME"
    fi

    # Add jenkins to the group that has the socket's GID.
    usermod -aG "$SOCKET_GROUP" jenkins
fi

# Drop privileges to the jenkins user and start Jenkins.
exec gosu jenkins /usr/local/bin/jenkins.sh
