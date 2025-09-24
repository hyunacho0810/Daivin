package com.daivin;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class DaivinApplication {

	public static void main(String[] args) {
		SpringApplication.run(DaivinApplication.class, args);
	}

}
