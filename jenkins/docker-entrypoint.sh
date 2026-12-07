#!/bin/bash
set -e

# When the host Docker socket is mounted into this container, it is owned by
# root:<docker-gid> on the host. The jenkins user inside the container needs a
# supplementary group whose GID matches the socket in order to talk to the
# Docker daemon. We mirror that GID here, then start Jenkins as the jenkins
# user so pipelines can run `docker build` / `docker run` without root.
if [ -S /var/run/docker.sock ]; then
    DOCKER_GID="$(stat -c '%g' /var/run/docker.sock)"

    # Create (or reuse) a group whose GID matches the mounted socket.
    if ! getent group dockerhost >/dev/null 2>&1; then
        groupadd -f -g "$DOCKER_GID" dockerhost 2>/dev/null || true
    fi

    # Add jenkins to the group only when its GID really matches the socket.
    SOCKET_GID="$(stat -c '%g' /var/run/docker.sock)"
    GROUP_GID="$(getent group dockerhost | cut -d: -f3)"
    if [ "$SOCKET_GID" = "$GROUP_GID" ]; then
        usermod -aG dockerhost jenkins
    fi
fi

# Drop privileges to the jenkins user and start Jenkins.
exec su -s /bin/bash jenkins -c "/usr/local/bin/jenkins.sh"
