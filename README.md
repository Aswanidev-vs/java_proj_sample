# Java web app — DevOps lab (Maven → WAR → Docker → nginx → Jenkins)

A small Java web application (Tomcat via `webapp-runner`, Maven WAR
packaging) served behind an nginx reverse proxy in Docker, with a Jenkins
pipeline that builds and deploys it automatically on every push to `main`.

The page at `/` is a short philosophy essay ("The Examined Life") whose
sources live in `meta/` and are packaged into the WAR at build time.

## Architecture

```
Browser ── http://java-webapp:8080/
  └─ Windows hosts file: java-webapp = 127.0.0.1
       └─ Docker Desktop forwards localhost:8080 into the Docker VM
            ├─ java-webapp-nginx (nginx:alpine, 127.0.0.1:8080)
            │     └─ proxies via Docker DNS to java-webapp:8080
            │          (resolver re-resolves every 10s, so container
            │           recreations by Jenkins are picked up live)
            ├─ java-webapp (java-webapp:latest, no published ports)
            │     └─ embedded Tomcat (webapp-runner) serves the WAR
            └─ jenkins-lab (127.0.0.1:8081)
                  └─ polls GitHub main every ~2 min, builds on change
```

All three containers run inside the Docker VM (WSL2 backend) on the
`devops-lab` bridge network. The app container publishes **no** host ports —
only nginx does, bound to localhost.

## Repository layout

| Path | What it is |
|---|---|
| `src/main/webapp/index.jsp` | Fallback page if the `meta/` copy step is removed |
| `src/main/webapp/WEB-INF/web.xml` | Servlet descriptor; `index.html` is the welcome file |
| `meta/index.html`, `meta/styles.css`, `meta/app.js` | Philosophy page sources (canonical copy) |
| `meta/DIRECTION.md` | Design brief for the page |
| `pom.xml` | Maven build; antrun copies `meta/` → `src/main/webapp/` during `process-resources` |
| `Dockerfile.runtime` | Runtime image: `eclipse-temurin:8-jre` + prebuilt WAR + webapp-runner |
| `nginx/nginx.conf` | Reverse proxy with dynamic-DNS upstream |
| `compose.yaml` | `java-app`, `nginx`, `jenkins` services on `devops-lab` |
| `Jenkinsfile` | Pipeline: checkout → Maven → Docker image → deploy → verify |
| `jenkins/Dockerfile`, `docker-entrypoint.sh` | Custom Jenkins image (Maven + Docker CLI; socket-GID entrypoint fix) |
| `jenkins/init.groovy` | Admin provisioning script — **not wired into the image** (see Notes) |
| `jenkins-backup/config-backup.xml` | Export of the old inline-script job (reference only, stale) |
| `Procfile` | Heroku-style run command (`$PORT`, `$JAVA_OPTS`) |

## Running

### Option A — full stack with Jenkins (recommended demo path)

Prerequisites: Docker Desktop running; one hosts-file line (below).

```powershell
# 1. Add to C:\Windows\System32\drivers\etc\hosts (as Administrator):
#    127.0.0.1 java-webapp
#    then: ipconfig /flushdns

# 2. Start everything
docker compose up -d --build
```

- Site: <http://java-webapp:8080/> (plain HTTP — Tomcat speaks HTTP only)
- Jenkins: <http://127.0.0.1:8081/> (login `admin` — see Notes)

### Option B — app + nginx only, no Jenkins

```bash
docker compose up -d java-app nginx
```

### Option C — without Docker (needs Maven + JDK 8+)

```bash
mvn clean package
java -jar target/dependency/webapp-runner.jar --port 8080 target/*.war
# http://localhost:8080/
```

## CI/CD — how Jenkins auto-builds

Job **`java-webapp-pipeline`** is configured as *Pipeline script from SCM*
(reads this repo's `Jenkinsfile`) with an **SCM polling trigger**
(`H/2 * * * *`). There is no webhook because Jenkins is bound to
`127.0.0.1` and unreachable from GitHub's servers; polling is the correct
trade-off for a localhost lab (≤ ~5 min latency after a push).

Pipeline stages: Checkout → `mvn -B clean package` → verify WAR +
webapp-runner exist → `docker build -f Dockerfile.runtime` → deploy
(container `java-webapp` on `devops-lab`, **no host port** — nginx owns
8080) → verify `http://java-webapp:8080/` responds (30 × 2 s retry).

**To trigger a build:** push to `main`, wait ~2 minutes. No clicking needed.
(Or click *Build Now* in the Jenkins UI.)

## Key concepts (the three things that bit us)

1. **Images vs containers vs VM.** An *image* is a read-only template; the
   green dot in Docker Desktop's Images tab only means "template exists."
   A *container* is a running process inside the Docker VM (the Linux VM
   Docker Desktop creates on Windows via WSL2). Check `docker ps`, not
   Images, to see what's actually running.
2. **Docker DNS is network-local.** Container names like `java-webapp`
   resolve *inside* the `devops-lab` network only. Your Windows browser
   uses Windows DNS — hence the hosts-file entry mapping `java-webapp`
   to `127.0.0.1`, where nginx listens.
3. **Never edit Jenkins `config.xml` behind its back.** Jenkins keeps job
   config in memory and rewrites the file on save/restart. Change jobs via
   the UI, the REST API, or the Script Console (`/scriptText`) so Jenkins
   applies *and persists* the change in one step.

## Notes / known issues

- `jenkins/init.groovy` (creates `admin`/`admin1234`) is **dead code** —
  it is never copied into the Jenkins image or mounted into
  `init.groovy.d/`. On a fresh `jenkins_data` volume Jenkins runs its
  setup wizard instead. The password in that file is a placeholder habit —
  do not reuse it anywhere real.
- `jenkins-backup/config-backup.xml` is a stale export of the old
  inline-script job (container `java-webapp`, port `8080:8080`). The live
  job no longer uses it.
- Mounting `/var/run/docker.sock` into Jenkins is root-equivalent access to
  the host Docker daemon. Fine for a local lab; do not copy this pattern
  into anything reachable from a network.
- Stack is EOL by design for the lab: Java 8, Tomcat 8.5 (webapp-runner
  8.5.11.3), Servlet 2.3 descriptor. Modernizing means Java 21 + Tomcat
  10.1/Jakarta, or Spring Boot (which replaces the webapp-runner dance).
- Teardown: `docker compose down` removes containers/network;
  `docker volume rm java_proj_sample_jenkins_data` wipes Jenkins state;
  delete the `127.0.0.1 java-webapp` hosts line to fully clean up.

## How this was built (origin)

Originally generated from the Maven webapp archetype, then extended:

```
mvn archetype:generate -DarchetypeArtifactId=maven-archetype-webapp
```

with `maven-dependency-plugin` copying `webapp-runner` into
`target/dependency/` at `package` phase (see `pom.xml`), plus the
`meta/` → webapp copy step, Docker/Jenkins/nginx layers on top.
