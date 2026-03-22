import logging
import uuid
from typing import Optional
from sentence_transformers import SentenceTransformer
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.config import settings

logger = logging.getLogger(__name__)


class EmbeddingService:
    """
    Handles text embeddings using sentence-transformers.
    Stores and retrieves from pgvector.
    """

    def __init__(self):
        logger.info(f"Loading embedding model: {settings.EMBEDDING_MODEL}")
        self.model = SentenceTransformer(settings.EMBEDDING_MODEL)
        self.dimension = settings.EMBEDDING_DIMENSION
        logger.info("Embedding model loaded.")

    def embed(self, text_input: str) -> list[float]:
        """Convert text to embedding vector."""
        vector = self.model.encode(text_input, normalize_embeddings=True)
        return vector.tolist()

    def embed_batch(self, texts: list[str]) -> list[list[float]]:
        """Convert multiple texts to embeddings efficiently."""
        vectors = self.model.encode(texts, normalize_embeddings=True, batch_size=32)
        return vectors.tolist()
    
    def store_embedding(
        self,
        db: Session,
        content: str,
        topic: str,
        cefr_level: str,
        content_type: str,
    ) -> str:
        """Store a knowledge chunk with its embedding in pgvector."""
        vector = self.embed(content)
        vector_str = "[" + ",".join(str(x) for x in vector) + "]"
        record_id = str(uuid.uuid4())

        db.execute(
            text("""
                INSERT INTO knowledge_embeddings
                    (id, content, topic, cefr_level, content_type, embedding)
                VALUES
                    (:id, :content, :topic, :cefr_level, :content_type, CAST(:embedding AS vector))
            """),
            {
                "id": record_id,
                "content": content,
                "topic": topic,
                "cefr_level": cefr_level,
                "content_type": content_type,
                "embedding": vector_str,
            },
        )
        db.commit()
        logger.info(f"Stored embedding [{content_type}] topic={topic} level={cefr_level}")
        return record_id

    # def store_embedding(
    #     self,
    #     db: Session,
    #     content: str,
    #     topic: str,
    #     cefr_level: str,
    #     content_type: str,
    # ) -> str:
    #     """Store a knowledge chunk with its embedding in pgvector."""
    #     vector = self.embed(content)
    #     record_id = str(uuid.uuid4())

    #     db.execute(
    #         text("""
    #             INSERT INTO knowledge_embeddings
    #                 (id, content, topic, cefr_level, content_type, embedding)
    #             VALUES
    #                 (:id, :content, :topic, :cefr_level, :content_type, :embedding::vector)
    #         """),
    #         {
    #             "id": record_id,
    #             "content": content,
    #             "topic": topic,
    #             "cefr_level": cefr_level,
    #             "content_type": content_type,
    #             "embedding": str(vector),
    #         },
    #     )
    #     db.commit()
    #     logger.info(f"Stored embedding [{content_type}] topic={topic} level={cefr_level}")
    #     return record_id
    
    def similarity_search(
        self,
        db: Session,
        query: str,
        cefr_level: Optional[str] = None,
        top_k: int = 5,
    ) -> list[dict]:
        """Retrieve top-k most similar knowledge chunks for RAG."""
        query_vector = self.embed(query)
        vector_str = "[" + ",".join(str(x) for x in query_vector) + "]"

        if cefr_level:
            results = db.execute(
                text("""
                    SELECT id, content, topic, cefr_level, content_type,
                           1 - (embedding <=> CAST(:query_vec AS vector)) AS similarity
                    FROM knowledge_embeddings
                    WHERE cefr_level = :level
                    ORDER BY embedding <=> CAST(:query_vec AS vector)
                    LIMIT :top_k
                """),
                {
                    "query_vec": vector_str,
                    "level": cefr_level,
                    "top_k": top_k,
                },
            ).fetchall()
        else:
            results = db.execute(
                text("""
                    SELECT id, content, topic, cefr_level, content_type,
                           1 - (embedding <=> CAST(:query_vec AS vector)) AS similarity
                    FROM knowledge_embeddings
                    ORDER BY embedding <=> CAST(:query_vec AS vector)
                    LIMIT :top_k
                """),
                {
                    "query_vec": vector_str,
                    "top_k": top_k,
                },
            ).fetchall()

        return [
            {
                "id": str(row.id),
                "content": row.content,
                "topic": row.topic,
                "cefr_level": row.cefr_level,
                "content_type": row.content_type,
                "similarity": float(row.similarity),
            }
            for row in results
        ]

    # def similarity_search(
    #     self,
    #     db: Session,
    #     query: str,
    #     cefr_level: Optional[str] = None,
    #     top_k: int = 5,
    # ) -> list[dict]:
    #     """
    #     Retrieve top-k most similar knowledge chunks for RAG.
    #     Optionally filter by CEFR level.
    #     """
    #     query_vector = self.embed(query)

    #     if cefr_level:
    #         results = db.execute(
    #             text("""
    #                 SELECT id, content, topic, cefr_level, content_type,
    #                        1 - (embedding <=> :query_vec::vector) AS similarity
    #                 FROM knowledge_embeddings
    #                 WHERE cefr_level = :level
    #                 ORDER BY embedding <=> :query_vec::vector
    #                 LIMIT :top_k
    #             """),
    #             {
    #                 "query_vec": str(query_vector),
    #                 "level": cefr_level,
    #                 "top_k": top_k,
    #             },
    #         ).fetchall()
    #     else:
    #         results = db.execute(
    #             text("""
    #                 SELECT id, content, topic, cefr_level, content_type,
    #                        1 - (embedding <=> :query_vec::vector) AS similarity
    #                 FROM knowledge_embeddings
    #                 ORDER BY embedding <=> :query_vec::vector
    #                 LIMIT :top_k
    #             """),
    #             {
    #                 "query_vec": str(query_vector),
    #                 "top_k": top_k,
    #             },
    #         ).fetchall()

    #     return [
    #         {
    #             "id": str(row.id),
    #             "content": row.content,
    #             "topic": row.topic,
    #             "cefr_level": row.cefr_level,
    #             "content_type": row.content_type,
    #             "similarity": float(row.similarity),
    #         }
    #         for row in results
    #     ]


# Singleton instance
embedding_service = EmbeddingService()