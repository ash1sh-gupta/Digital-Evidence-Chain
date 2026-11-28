package com.digitalevidencechain.repository;

import com.digitalevidencechain.model.CustodyLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CustodyLogRepository extends JpaRepository<CustodyLog, Long> {
    List<CustodyLog> findAllByEvidenceIdOrderByLogTimestampDesc(Long evidenceId);
    List<CustodyLog> findAllByOrderByLogTimestampDesc();
}
