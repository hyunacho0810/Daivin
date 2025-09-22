// presentation/submission/dto/ListSubmissionsResponse.java
package com.daivin.submission.presentation.dto;

import java.util.List;

public record ListSubmissionsResponse(
        int page, int size, long totalElements, int totalPages,
        List<Item> items
) {
    public record Item(Long id, String title, String status, String updatedAt, Long companyId) {}
}
