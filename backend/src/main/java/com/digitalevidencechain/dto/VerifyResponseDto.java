package com.digitalevidencechain.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerifyResponseDto {
    private boolean verified;
    private String originalHash;
    private String currentHash;
    private String message;
    private EvidenceDto evidence;
}
