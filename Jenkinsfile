
pipeline {
    agent any

    options {
        timestamps()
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

        stage('Deploy') {
            steps {
                sh '''
                    set -eu

                    RELEASE="release-${BUILD_NUMBER}"
                    TEMP_DIR="/deployment/${RELEASE}.tmp"
                    FINAL_DIR="/deployment/${RELEASE}"

                    mkdir -p "$TEMP_DIR"

                    cp target/java-tomcat-maven-example.war \
                       "$TEMP_DIR/application.war"

                    cp target/dependency/webapp-runner.jar \
                       "$TEMP_DIR/webapp-runner.jar"

                    mv "$TEMP_DIR" "$FINAL_DIR"

                    echo "$RELEASE" > /deployment/current.tmp
                    mv /deployment/current.tmp /deployment/current

                    echo "Published $RELEASE"
                '''
            }
        }

        stage('Verify Deployment') {
            steps {
                sh '''
                    set -eu

                    for i in $(seq 1 30); do
                        if curl -fsS http://java-app:8080/ > /dev/null; then
                            echo "Application is responding!"
                            exit 0
                        fi

                        sleep 2
                    done

                    echo "Application did not respond in time"
                    exit 1
                '''
            }
        }
    }
}
