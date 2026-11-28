package com.digitalevidencechain.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "custody_log")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustodyLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "evidence_id", nullable = false)
    private Evidence evidence;

    @Enumerated(EnumType.STRING)
    @Column(name = "action", nullable = false)
    private ActionType action;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "log_timestamp", nullable = false)
    private LocalDateTime logTimestamp;

    @PrePersist
    public void prePersist() {
        if (logTimestamp == null) {
            logTimestamp = LocalDateTime.now();
        }
    }
}
