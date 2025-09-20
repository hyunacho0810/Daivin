package com.daivin.submission.application;

import com.daivin.catalog.query.FormQueryRepository;
import com.daivin.submission.domain.Submission;
import com.daivin.submission.domain.SubmissionRepository;
import com.daivin.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class SubmissionQueryService {

    private final SubmissionRepository submissionRepository;
    private final FormQueryRepository formQueryRepository;

    @Transactional(readOnly = true)
    public Submission getOne(Long submissionId, boolean withAnswers) {
        return (withAnswers
                ? submissionRepository.findByIdWithAnswers(submissionId)
                : submissionRepository.findById(submissionId))
                .orElseThrow(() -> new NotFoundException("Submission not found: " + submissionId));
    }

    @Transactional(readOnly = true)
    public Page<Submission> listByUser(Long userId, Pageable pageable) {
        return submissionRepository.findPageByUser(userId, pageable);
    }

    @Transactional(readOnly = true)
    public FormQueryRepository.FormView getFormView(Long formVersionId) {
        return formQueryRepository.getFormView(formVersionId);
    }

    public record CursorPage<T>(List<T> items, boolean hasNext, String nextCursor) {}

    @Transactional(readOnly = true)
    public CursorPage<Submission> listByUserWithCursor(Long userId, Integer size, String after) {
        int limit = (size == null || size <= 0) ? 20 : size;

        LocalDateTime cursorUpdatedAt = null;
        Long cursorId = null;
        if (after != null && !after.isBlank()) {
            String decoded = new String(java.util.Base64.getUrlDecoder().decode(after));
            String[] parts = decoded.split("\\|");
            cursorUpdatedAt = LocalDateTime.parse(parts[0]);
            cursorId = Long.parseLong(parts[1]);
        }

        List<Submission> list = submissionRepository.findByUserAfter(userId, cursorUpdatedAt, cursorId, limit);
        boolean hasNext = list.size() > limit;
        if (hasNext) list = list.subList(0, limit);

        String nextCursor = null;
        if (hasNext) {
            Submission last = list.get(list.size() - 1);
            String raw = last.getUpdatedAt().toString() + "|" + last.getId();
            nextCursor = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes());
        }

        return new CursorPage<>(list, hasNext, nextCursor);
    }

    @Transactional(readOnly = true)
    public Map<Long, Long> getCompanyIdMapByFormVersionIds(Set<Long> formVersionIds) {
        return formQueryRepository.getCompanyIdsByFormVersionIds(formVersionIds);
    }
}