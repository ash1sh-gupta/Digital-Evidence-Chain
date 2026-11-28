package com.digitalevidencechain.controller;

import com.digitalevidencechain.dto.CustodyLogDto;
import com.digitalevidencechain.model.CustodyLog;
import com.digitalevidencechain.repository.CustodyLogRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/custody")
public class CustodyLogController {

    private final CustodyLogRepository custodyLogRepository;
    private final com.digitalevidencechain.repository.UserRepository userRepository;

    public CustodyLogController(CustodyLogRepository custodyLogRepository, com.digitalevidencechain.repository.UserRepository userRepository) {
        this.custodyLogRepository = custodyLogRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<List<CustodyLogDto>> getGlobalCustodyLogs() {
        List<CustodyLog> logs = custodyLogRepository.findAllByOrderByLogTimestampDesc();
        
        org.springframework.security.core.Authentication authentication = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        com.digitalevidencechain.model.User user = userRepository.findByUsername(authentication.getName()).orElse(null);

        if (user != null) {
            logs = logs.stream()
                .filter(l -> l.getUser().getId().equals(user.getId()))
                .collect(Collectors.toList());
        }
        
        List<CustodyLogDto> dtos = logs.stream().map(this::mapToDto).collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{evidenceId}")
    public ResponseEntity<List<CustodyLogDto>> getCustodyLogsForEvidence(@PathVariable Long evidenceId) {
        List<CustodyLog> logs = custodyLogRepository.findAllByEvidenceIdOrderByLogTimestampDesc(evidenceId);
        List<CustodyLogDto> dtos = logs.stream().map(this::mapToDto).collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    private CustodyLogDto mapToDto(CustodyLog log) {
        return CustodyLogDto.builder()
                .id(log.getId())
                .evidenceId(log.getEvidence().getId())
                .fileName(log.getEvidence().getFileName())
                .fileHash(log.getEvidence().getFileHash())
                .action(log.getAction().name())
                .username(log.getUser().getUsername())
                .timestamp(log.getLogTimestamp())
                .build();
    }
}
