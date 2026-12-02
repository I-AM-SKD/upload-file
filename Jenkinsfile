pipeline {
    agent any

    environment {
        REMOTE_DIR = '/opt/file-drop'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Deploy') {
            steps {
                withCredentials([string(credentialsId: 'ec2-host', variable: 'EC2_HOST')]) {
                    sshagent(credentials: ['ec2-ssh-key']) {
                        sh '''
                            scp -r -o StrictHostKeyChecking=no \
                              app nginx Dockerfile docker-compose.yml .dockerignore \
                              ubuntu@${EC2_HOST}:${REMOTE_DIR}/

                            ssh -o StrictHostKeyChecking=no ubuntu@${EC2_HOST} "
                              sudo cp ${REMOTE_DIR}/nginx/lazyskd.com.conf /etc/nginx/sites-available/lazyskd.com &&
                              sudo ln -sf /etc/nginx/sites-available/lazyskd.com /etc/nginx/sites-enabled/lazyskd.com &&
                              sudo rm -f /etc/nginx/sites-enabled/default &&
                              sudo nginx -t &&
                              sudo systemctl reload nginx &&
                              cd ${REMOTE_DIR} &&
                              docker compose up -d --build
                            "
                        '''
                    }
                }
            }
        }
    }
}
