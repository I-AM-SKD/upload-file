variable "aws_region" {
  default = "ap-southeast-1"
}

variable "instance_type" {
  default = "t3.micro"
}

variable "key_name" {
  type    = string
  description = "The name of the key pair to use for the instance"
  default = "file-drop-key"
}

variable "allowed_ssh_cidr" {
  type    = string
  default = "0.0.0.0/0"
}