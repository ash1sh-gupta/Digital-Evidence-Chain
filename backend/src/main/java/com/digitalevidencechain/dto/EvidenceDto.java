package com.digitalevidencechain.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class EvidenceDto {
    private Long id;
    private String fileName;
    private String fileHash;
    private Long fileSize;
    private String uploaderUsername;
    private LocalDateTime uploadTimestamp;
}
