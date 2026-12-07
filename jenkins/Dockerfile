
FROM jenkins/jenkins:lts-jdk21

USER root

RUN apt-get update && \
    apt-get install -y maven docker.io git curl && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# Custom entrypoint so the jenkins user can access the host's Docker socket
# (mounted at /var/run/docker.sock) without running the whole container as root.
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
