package com.digitalevidencechain.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class CustodyLogDto {
    private Long id;
    private Long evidenceId;
    private String fileName;
    private String fileHash;
    private String action;
    private String username;
    private LocalDateTime timestamp;
}
