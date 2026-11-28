package com.digitalevidencechain.dto;

import lombok.Data;

@Data
public class EvidenceRequest {
    private String fileName;
    private String fileHash;
    private Long fileSize;
}
