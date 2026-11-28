package com.digitalevidencechain.controller;

import com.digitalevidencechain.dto.EvidenceDto;
import com.digitalevidencechain.dto.VerifyResponseDto;
import com.digitalevidencechain.model.ActionType;
import com.digitalevidencechain.model.CustodyLog;
import com.digitalevidencechain.model.Evidence;
import com.digitalevidencechain.model.User;
import com.digitalevidencechain.repository.CustodyLogRepository;
import com.digitalevidencechain.repository.EvidenceRepository;
import com.digitalevidencechain.repository.UserRepository;
import com.digitalevidencechain.service.EvidenceService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/evidence")
public class EvidenceController {

    private final EvidenceRepository evidenceRepository;
    private final UserRepository userRepository;
    private final CustodyLogRepository custodyLogRepository;
    private final EvidenceService evidenceService;

    public EvidenceController(EvidenceRepository evidenceRepository, UserRepository userRepository, CustodyLogRepository custodyLogRepository, EvidenceService evidenceService) {
        this.evidenceRepository = evidenceRepository;
        this.userRepository = userRepository;
        this.custodyLogRepository = custodyLogRepository;
        this.evidenceService = evidenceService;
    }

    @GetMapping
    public ResponseEntity<List<EvidenceDto>> getAllEvidence(@RequestParam(required = false) String search, @RequestParam(required = false) String type) {
        List<Evidence> evidenceList;
        if (search != null && !search.trim().isEmpty()) {
            evidenceList = evidenceRepository.searchActiveEvidence(search);
        } else {
            evidenceList = evidenceRepository.findAllActiveOrderByUploadTimestampDesc();
        }

        if (type != null && !type.equals("All Types")) {
            evidenceList = evidenceList.stream().filter(e -> {
                boolean isImage = e.getFileName().toLowerCase().matches(".*\\.(jpeg|jpg|gif|png)$");
                if (type.equals("Images")) return isImage;
                if (type.equals("Documents")) return !isImage;
                return true;
            }).collect(Collectors.toList());
        }

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByUsername(authentication.getName()).orElse(null);

        if (user != null) {
            evidenceList = evidenceList.stream()
                .filter(e -> e.getUploader().getId().equals(user.getId()))
                .collect(Collectors.toList());
        }

        List<EvidenceDto> dtos = evidenceList.stream().map(this::mapToDto).collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadEvidence(@RequestParam("file") MultipartFile file) {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            User user = userRepository.findByUsername(authentication.getName()).orElse(null);
            if (user == null) {
                return ResponseEntity.status(401).body("User not found");
            }

            Evidence evidence = evidenceService.uploadEvidence(file, user);
            return ResponseEntity.ok(mapToDto(evidence));
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Upload failed: " + e.getMessage());
        }
    }

    @PostMapping("/{id}/verify")
    public ResponseEntity<?> verifyEvidence(@PathVariable Long id) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByUsername(authentication.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(401).body("User not found");
        }

        VerifyResponseDto response = evidenceService.verifyEvidence(id, user);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> revokeEvidence(@PathVariable Long id) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findByUsername(authentication.getName()).orElse(null);
        
        Evidence evidence = evidenceRepository.findById(id).orElse(null);
        if (evidence != null && user != null) {
            evidence.setIsActive(false);
            evidenceRepository.save(evidence);

            CustodyLog log = CustodyLog.builder()
                    .evidence(evidence)
                    .user(user)
                    .action(ActionType.REVOKED)
                    .logTimestamp(LocalDateTime.now())
                    .build();
            custodyLogRepository.save(log);
            return ResponseEntity.ok("Evidence revoked successfully.");
        }
        return ResponseEntity.status(404).body("Evidence not found.");
    }

    private EvidenceDto mapToDto(Evidence evidence) {
        return EvidenceDto.builder()
                .id(evidence.getId())
                .fileName(evidence.getFileName())
                .fileHash(evidence.getFileHash())
                .fileSize(evidence.getFileSize())
                .uploaderUsername(evidence.getUploader().getUsername())
                .uploadTimestamp(evidence.getUploadTimestamp())
                .build();
    }
}

