output "ec2_public_ip" {
  value = aws_instance.file_upload_ec2.public_ip
}