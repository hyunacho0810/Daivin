// com/daivin/notification/infrastructure/NotificationRepository.java
package com.daivin.notification.infrastructure;

import com.daivin.notification.domain.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    Page<Notification> findByUserIdOrderByNotifiedAtDesc(Long userId, Pageable pageable);

    Optional<Notification> findByIdAndUserId(Long id, Long userId);

    @Modifying
    @Query("delete from Notification n where n.id = :id and n.userId = :userId")
    int deleteByIdAndUserId(@Param("id") Long id, @Param("userId") Long userId);

    @Modifying
    @Query("delete from Notification n where n.userId = :userId")
    int deleteAllByUserId(@Param("userId") Long userId);
}
