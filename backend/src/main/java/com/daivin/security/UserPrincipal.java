package com.daivin.security;

import com.daivin.user.domain.Role;

/**
 * 컨트롤러에서 @AuthenticationPrincipal로 타입 안전하게 사용하는 Principal
 */
public class UserPrincipal {

    private final Long userId;
    private final Role role;

    public UserPrincipal(Long userId, Role role) {
        this.userId = userId;
        this.role = role;
    }

    public Long getUserId() {
        return userId;
    }

    public Role getRole() {
        return role;
    }



}


