package com.daivin.interview.application;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.client.HttpStatusCodeException;

import com.daivin.interview.application.dto.FastApiGenerateResponse;
import java.util.Map;

@Component
public class ExternalQuestionClient {

    private final RestTemplate restTemplate;
    private final String baseUrl;

    public ExternalQuestionClient(
            @Value("${FASTAPI_BASE_URL:http://fastapi:8000}") String baseUrl
    ) {
        this.baseUrl = baseUrl;
        this.restTemplate = new RestTemplate();
    }

    public FastApiGenerateResponse generateQuestions(Map<String, Object> payload) {
        String url = baseUrl + "/v1/questions/generate_and_session";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> req = new HttpEntity<>(payload, headers);
        try {
            var resp = restTemplate.postForEntity(url, req, FastApiGenerateResponse.class);
            return resp.getBody();
        } catch (HttpStatusCodeException ex) {
            throw ex;
        }
    }

    public String getBaseUrl() { return baseUrl; }
}


