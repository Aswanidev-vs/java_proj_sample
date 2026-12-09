#!/bin/bash
set -e

# When the host Docker socket is mounted into this container, it is owned by
# root:<docker-gid> on the host. The jenkins user inside the container needs to
# be a member of the group that owns the socket in order to talk to the Docker
# daemon. We add jenkins to that group here, then start Jenkins as the jenkins
# user (via gosu for proper signal handling as PID 1) so pipelines can run
# `docker build` / `docker run` without root.
if [ -S /var/run/docker.sock ]; then
    SOCKET_GID="$(stat -c '%g' /var/run/docker.sock)"
    SOCKET_GROUP="$(stat -c '%G' /var/run/docker.sock)"

    # Ensure the group exists inside the container with the socket's GID.
    if ! getent group "$SOCKET_GROUP" >/dev/null 2>&1; then
        groupadd -f -g "$SOCKET_GID" "$SOCKET_GROUP" 2>/dev/null || true
    fi

    # Add jenkins to the socket's owning group.
    usermod -aG "$SOCKET_GROUP" jenkins 2>/dev/null || true
fi

# Drop privileges to the jenkins user and start Jenkins.
exec gosu jenkins /usr/local/bin/jenkins.sh
