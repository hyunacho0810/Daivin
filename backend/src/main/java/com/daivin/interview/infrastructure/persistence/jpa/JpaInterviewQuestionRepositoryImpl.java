package com.daivin.interview.infrastructure.persistence.jpa;

import com.daivin.interview.domain.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
@Transactional(readOnly = true)
public class JpaInterviewQuestionRepositoryImpl implements InterviewQuestionRepository {

    @PersistenceContext
    private EntityManager em;

    @Override
    public Optional<InterviewQuestion> findNextPending(Long interviewId, QuestionOrigin origin) {
        List<InterviewQuestion> list = em.createQuery(
                        "select q from InterviewQuestion q where q.interviewId = :iid and q.origin = :origin and q.state = :state order by q.position asc",
                        InterviewQuestion.class)
                .setParameter("iid", interviewId)
                .setParameter("origin", origin)
                .setParameter("state", QuestionState.PENDING)
                .setMaxResults(1)
                .getResultList();
        return list.stream().findFirst();
    }

    @Override
    public Optional<InterviewQuestion> findByIdAndInterviewId(Long questionId, Long interviewId) {
        List<InterviewQuestion> list = em.createQuery(
                        "select q from InterviewQuestion q where q.id = :qid and q.interviewId = :iid",
                        InterviewQuestion.class)
                .setParameter("qid", questionId)
                .setParameter("iid", interviewId)
                .getResultList();
        return list.stream().findFirst();
    }

    @Override
    @Transactional
    public InterviewQuestion save(InterviewQuestion question) {
        if (question.getId() == null) {
            em.persist(question);
            return question;
        }
        return em.merge(question);
    }

    @Override
    public java.util.List<InterviewQuestion> findAllByInterviewIdOrderByPositionAsc(Long interviewId) {
        return em.createQuery(
                        "select q from InterviewQuestion q where q.interviewId = :iid order by q.position asc",
                        InterviewQuestion.class)
                .setParameter("iid", interviewId)
                .getResultList();
    }

    @Override
    public Integer findMaxPositionByInterviewId(Long interviewId) {
        Integer max = em.createQuery(
                        "select max(q.position) from InterviewQuestion q where q.interviewId = :iid",
                        Integer.class)
                .setParameter("iid", interviewId)
                .getSingleResult();
        return max;
    }
}

