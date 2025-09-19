package com.daivin.shared.jpa;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import java.nio.ByteBuffer;
import java.util.UUID;

/**
 * UUID <-> BINARY(16) 매핑 컨버터
 */
@Converter(autoApply = false)
public class UuidBinaryConverter implements AttributeConverter<UUID, byte[]> {

    @Override
    public byte[] convertToDatabaseColumn(UUID attribute) {
        if (attribute == null) return null;
        ByteBuffer bb = ByteBuffer.allocate(16);
        bb.putLong(attribute.getMostSignificantBits());
        bb.putLong(attribute.getLeastSignificantBits());
        return bb.array();
    }

    @Override
    public UUID convertToEntityAttribute(byte[] dbData) {
        if (dbData == null) return null;
        if (dbData.length != 16) throw new IllegalArgumentException("Invalid UUID byte array length: " + dbData.length);
        ByteBuffer bb = ByteBuffer.wrap(dbData);
        long most = bb.getLong();
        long least = bb.getLong();
        return new UUID(most, least);
    }
}


