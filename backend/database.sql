CREATE DATABASE IF NOT EXISTS Rugoma_Global_Teechnologies_ltd;

USE Rugoma_Global_Teechnologies_ltd;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    role VARCHAR(50) DEFAULT 'owner',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS visitor_in (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visitor_name VARCHAR(150) NOT NULL,
    phone VARCHAR(50),
    purpose VARCHAR(255),
    check_in_time VARCHAR(50),
    date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS visitor_out (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visitor_in_id INT NOT NULL,
    check_out_time VARCHAR(50),
    date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (visitor_in_id) REFERENCES visitor_in(id)
);

INSERT IGNORE INTO users (email,password,role)
VALUES ('owner@rugoma.rw','12345','owner');
