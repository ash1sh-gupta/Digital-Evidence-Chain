package com.digitalevidencechain.service;

import com.digitalevidencechain.dto.EvidenceDto;
import com.digitalevidencechain.dto.VerifyResponseDto;
import com.digitalevidencechain.model.ActionType;
import com.digitalevidencechain.model.CustodyLog;
import com.digitalevidencechain.model.Evidence;
import com.digitalevidencechain.model.User;
import com.digitalevidencechain.repository.CustodyLogRepository;
import com.digitalevidencechain.repository.EvidenceRepository;
import com.digitalevidencechain.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.transaction.annotation.Transactional;

import java.io.File;
import java.io.FileInputStream;
import java.time.LocalDateTime;

@Service
public class EvidenceService {

    private final EvidenceRepository evidenceRepository;
    private final CustodyLogRepository custodyLogRepository;
    private final FileStorageService fileStorageService;
    private final HashService hashService;

    public EvidenceService(EvidenceRepository evidenceRepository,
                           CustodyLogRepository custodyLogRepository,
                           FileStorageService fileStorageService,
                           HashService hashService) {
        this.evidenceRepository = evidenceRepository;
        this.custodyLogRepository = custodyLogRepository;
        this.fileStorageService = fileStorageService;
        this.hashService = hashService;
    }

    @Transactional
    public Evidence uploadEvidence(MultipartFile file, User user) throws Exception {
        // 1. Store the file to disk
        String filePath = fileStorageService.store(file);
        
        // 2. Compute SHA-256 of the stored file
        File storedFile = fileStorageService.loadFileAsResource(filePath);
        String fileHash;
        try (FileInputStream fis = new FileInputStream(storedFile)) {
            fileHash = hashService.computeSHA256(fis);
        }

        // 3. Persist Evidence to DB
        Evidence evidence = Evidence.builder()
                .fileName(file.getOriginalFilename())
                .fileHash(fileHash)
                .filePath(filePath)
                .fileSize(file.getSize())
                .uploader(user)
                .uploadTimestamp(LocalDateTime.now())
                .isActive(true)
                .build();
        evidence = evidenceRepository.save(evidence);

        // 4. Create Custody Log (Audit Record)
        CustodyLog log = CustodyLog.builder()
                .evidence(evidence)
                .user(user)
                .action(ActionType.UPLOADED)
                .logTimestamp(LocalDateTime.now())
                .build();
        custodyLogRepository.save(log);

        return evidence;
    }

    @Transactional
    public VerifyResponseDto verifyEvidence(Long evidenceId, User user) {
        Evidence evidence = evidenceRepository.findById(evidenceId).orElse(null);
        if (evidence == null || !evidence.getIsActive()) {
            return VerifyResponseDto.builder()
                    .verified(false)
                    .message("Evidence not found or inactive in ledger.")
                    .build();
        }

        try {
            // Read file from disk
            File storedFile = fileStorageService.loadFileAsResource(evidence.getFilePath());
            String currentHash;
            try (FileInputStream fis = new FileInputStream(storedFile)) {
                currentHash = hashService.computeSHA256(fis);
            }

            boolean isVerified = currentHash.equals(evidence.getFileHash());

            if (isVerified) {
                CustodyLog log = CustodyLog.builder()
                        .evidence(evidence)
                        .user(user)
                        .action(ActionType.VERIFIED)
                        .logTimestamp(LocalDateTime.now())
                        .build();
                custodyLogRepository.save(log);
            }

            EvidenceDto dto = EvidenceDto.builder()
                    .id(evidence.getId())
                    .fileName(evidence.getFileName())
                    .fileHash(evidence.getFileHash())
                    .fileSize(evidence.getFileSize())
                    .uploaderUsername(evidence.getUploader().getUsername())
                    .uploadTimestamp(evidence.getUploadTimestamp())
                    .build();

            return VerifyResponseDto.builder()
                    .verified(isVerified)
                    .originalHash(evidence.getFileHash())
                    .currentHash(currentHash)
                    .message(isVerified ? "Integrity Verified." : "Tampering Detected!")
                    .evidence(dto)
                    .build();

        } catch (Exception e) {
            return VerifyResponseDto.builder()
                    .verified(false)
                    .message("Failed to read stored file for verification: " + e.getMessage())
                    .build();
        }
    }
}
