
pipeline {
    agent any

    options {
        timestamps()
    }

    environment {
        APP_IMAGE = 'java-webapp:latest'
        APP_CONTAINER = 'java-webapp'
        APP_PORT = '8080'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build') {
            steps {
                echo 'Building Java application with Maven'

                sh 'mvn -B clean package'
            }
        }

        stage('Verify Build') {
            steps {
                sh '''
                    test -f target/java-tomcat-maven-example.war
                    test -f target/dependency/webapp-runner.jar

                    echo "WAR and webapp-runner found successfully"
                '''
            }
        }

        stage('Build Docker Image') {
            steps {
                sh "docker build --no-cache -f Dockerfile.runtime -t ${APP_IMAGE} ."
            }
        }

        stage('Deploy') {
            steps {
                sh '''
                    set -eu

                    docker rm -f "$APP_CONTAINER" 2>/dev/null || true

                    # No -p here: nginx owns host 127.0.0.1:8080 and
                    # proxies to this container over devops-lab.
                    docker run -d \
                        --name "$APP_CONTAINER" \
                        --network devops-lab \
                        --restart unless-stopped \
                        "$APP_IMAGE"
                '''
            }
        }

        stage('Verify Deployment') {
            steps {
                sh '''
                    set -eu

                    for i in $(seq 1 30); do
                        if curl -fsS http://java-webapp:8080/ > /dev/null; then
                            echo "Application is responding!"
                            exit 0
                        fi

                        sleep 2
                    done

                    echo "Application did not respond in time"
                    docker logs "$APP_CONTAINER" || true
                    exit 1
                '''
            }
        }
    }
}
