package com.daivin.submission.infrastructure.persistence.jpa;

import com.daivin.submission.domain.Submission;
import com.daivin.submission.domain.SubmissionRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class JpaSubmissionRepositoryImpl implements SubmissionRepository {

    @PersistenceContext
    private EntityManager em;

    @Override
    @Transactional
    public Submission save(Submission agg) {
        if (agg.getId() == null) {
            em.persist(agg);
            return agg;
        }
        return em.merge(agg);
    }

    @Override
    public Optional<Submission> findById(Long id) {
        return Optional.ofNullable(em.find(Submission.class, id));
    }

    @Override
    public Optional<Submission> findByIdWithAnswers(Long id) {
        List<Submission> list = em.createQuery(
                        "select s from Submission s " +
                                "left join fetch s.answers a " +
                                "where s.id = :id", Submission.class)
                .setParameter("id", id)
                .getResultList();
        return list.stream().findFirst();
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        Submission ref = em.getReference(Submission.class, id);
        em.remove(ref);
    }

    @Override
    public Page<Submission> findPageByUser(Long userId, Pageable pageable) {
        TypedQuery<Submission> cq = em.createQuery(
                "select s from Submission s " +
                        "where s.userId = :userId " +
                        "order by s.updatedAt desc", Submission.class);
        cq.setParameter("userId", userId);
        cq.setFirstResult((int) pageable.getOffset());
        cq.setMaxResults(pageable.getPageSize());
        List<Submission> content = cq.getResultList();

        Long total = em.createQuery(
                        "select count(s) from Submission s where s.userId = :userId", Long.class)
                .setParameter("userId", userId)
                .getSingleResult();

        return new PageImpl<>(content, pageable, total);
    }

    @Override
    public long countByUserId(Long userId) {
        return em.createQuery("select count(s) from Submission s where s.userId = :userId", Long.class)
                .setParameter("userId", userId)
                .getSingleResult();
    }

    @Override
    public List<Submission> findByUserAfter(Long userId,
                                            LocalDateTime cursorUpdatedAt,
                                            Long cursorId,
                                            int size) {
        String jpqlFirst =
                "select s from Submission s " +
                        "where s.userId = :userId " +
                        "order by s.updatedAt desc, s.id desc";

        String jpqlAfter =
                "select s from Submission s " +
                        "where s.userId = :userId and " +
                        " (s.updatedAt < :cursorUpdatedAt or (s.updatedAt = :cursorUpdatedAt and s.id < :cursorId)) " +
                        "order by s.updatedAt desc, s.id desc";

        TypedQuery<Submission> q = (cursorUpdatedAt == null || cursorId == null)
                ? em.createQuery(jpqlFirst, Submission.class)
                : em.createQuery(jpqlAfter, Submission.class)
                .setParameter("cursorUpdatedAt", cursorUpdatedAt)
                .setParameter("cursorId", cursorId);

        q.setParameter("userId", userId);
        q.setMaxResults(size + 1); // hasNext 판별용
        return q.getResultList();
    }
}