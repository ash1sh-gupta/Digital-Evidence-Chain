package com.digitalevidencechain.repository;

import com.digitalevidencechain.model.Evidence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@Repository
public interface EvidenceRepository extends JpaRepository<Evidence, Long> {
    List<Evidence> findByUploaderIdOrderByUploadTimestampDesc(Long uploaderId);
    
    @Query("SELECT e FROM Evidence e WHERE e.isActive = true ORDER BY e.uploadTimestamp DESC")
    List<Evidence> findAllActiveOrderByUploadTimestampDesc();

    @Query("SELECT e FROM Evidence e WHERE e.isActive = true AND " +
           "(LOWER(e.fileName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(e.fileHash) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY e.uploadTimestamp DESC")
    List<Evidence> searchActiveEvidence(@Param("search") String search);

    Evidence findByFileHashAndIsActiveTrue(String fileHash);
}
