package com.daivin.interview.infrastructure.persistence.jpa;

import com.daivin.interview.domain.Interview;
import com.daivin.interview.domain.InterviewRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;
import java.util.List;

@Repository
@Transactional(readOnly = true)
public class JpaInterviewRepositoryImpl implements InterviewRepository {

    @PersistenceContext
    private EntityManager em;

    @Override
    @Transactional
    public Interview save(Interview interview) {
        if (interview.getId() == null) {
            em.persist(interview);
            return interview;
        }
        return em.merge(interview);
    }

    @Override
    public Optional<Interview> findBySessionId(UUID sessionId) {
        var list = em.createQuery("select i from Interview i where i.sessionId = :sid", Interview.class)
                .setParameter("sid", sessionId)
                .getResultList();
        return list.stream().findFirst();
    }

    public Optional<Interview> findById(Long id) {
        Interview e = em.find(Interview.class, id);
        return Optional.ofNullable(e);
    }

    @Override
    public long countByUserId(Long userId) {
        return em.createQuery("select count(i) from Interview i where i.userId = :userId", Long.class)
                .setParameter("userId", userId)
                .getSingleResult();
    }

    @Override
    public List<Interview> findByUserId(Long userId) {
        return em.createQuery("select i from Interview i where i.userId = :userId", Interview.class)
                .setParameter("userId", userId)
                .getResultList();
    }

    public List<Interview> findFailedEligibleForRetry(int maxRows, int maxRetry) {
        return em.createQuery(
                        "select i from Interview i " +
                                "where i.status = :st " +
                                "and i.analysisRetryCount < :maxRetry " +
                                "and (i.analysisNextRetryAt is null or i.analysisNextRetryAt <= CURRENT_TIMESTAMP) " +
                                "order by i.updatedAt asc",
                        Interview.class)
                .setParameter("st", com.daivin.interview.domain.InterviewStatus.FAILED)
                .setParameter("maxRetry", maxRetry)
                .setMaxResults(maxRows)
                .getResultList();
    }

    public List<Interview> findAnalyzingStale(int maxRows, java.time.LocalDateTime olderThan) {
        return em.createQuery(
                        "select i from Interview i " +
                                "where i.status = :st " +
                                "and i.updatedAt <= :older " +
                                "order by i.updatedAt asc",
                        Interview.class)
                .setParameter("st", com.daivin.interview.domain.InterviewStatus.ANALYZING)
                .setParameter("older", olderThan)
                .setMaxResults(maxRows)
                .getResultList();
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        Interview ref = em.find(Interview.class, id);
        if (ref != null) {
            em.remove(ref);
        }
    }
}


