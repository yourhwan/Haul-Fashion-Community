import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { getCurrentUser } from '../services/authService';
import { colors, spacing, layout, typography } from '../constants/theme';

export default function CommentList({ comments, onReply, replyingTo, onDelete }) {
  const user = getCurrentUser();

  const formatDate = (date) => {
    if (!date) return '';
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '방금 전';
    if (minutes < 60) return `${minutes}분 전`;
    if (hours < 24) return `${hours}시간 전`;
    if (days < 7) return `${days}일 전`;
    return date.toLocaleDateString('ko-KR');
  };

  const renderComment = (comment, isReply = false) => {
    if (!comment || !comment.id) {
      console.warn('유효하지 않은 댓글:', comment);
      return null;
    }

    // 삭제된 댓글인 경우
    if (comment.isDeleted) {
      // 대댓글이 있는 경우에도 표시 (대댓글은 유지)
      const hasReplies = comment.replies && comment.replies.length > 0;
      return (
        <View
          key={comment.id}
          style={[styles.comment, isReply && styles.replyComment]}
        >
          <Text style={styles.deletedText}>삭제된 댓글입니다.</Text>
          {/* 대댓글이 있는 경우 대댓글 표시 */}
          {hasReplies && (
            <View style={styles.repliesContainer}>
              {comment.replies.map((reply) => {
                if (!reply || !reply.id) return null;
                return renderComment(reply, true);
              })}
            </View>
          )}
        </View>
      );
    }

    return (
      <View key={comment.id} style={[styles.comment, isReply && styles.replyComment]}>
        <View style={styles.commentHeader}>
          <Text style={styles.commentAuthor}>
            {comment.authorNickname || '익명'}
          </Text>
          <Text style={styles.commentDate}>
            {formatDate(comment.createdAt)}
          </Text>
        </View>
        <Text style={styles.commentContent}>{comment.content || ''}</Text>
        <View style={styles.commentActions}>
          {/* 답글 버튼: depth가 0인 댓글에만 표시 (답글에는 답글 불가) */}
          {user && (!isReply && (comment.depth === undefined || comment.depth === 0)) && (
            <TouchableOpacity
              style={styles.replyButton}
              onPress={() => onReply(comment.id)}
            >
              <Text
                style={[
                  styles.replyButtonText,
                  replyingTo === comment.id && styles.replyButtonActive,
                ]}
              >
                답글
              </Text>
            </TouchableOpacity>
          )}
          {/* 삭제 버튼: 작성자 본인만 표시 */}
          {user && comment.authorUid === user.uid && onDelete && (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => {
                const isWeb = typeof window !== 'undefined';
                let shouldDelete = false;
                
                if (isWeb) {
                  shouldDelete = window.confirm('정말 이 댓글을 삭제하시겠습니까?');
                } else {
                  Alert.alert('댓글 삭제', '정말 이 댓글을 삭제하시겠습니까?', [
                    { text: '취소', style: 'cancel' },
                    {
                      text: '삭제',
                      style: 'destructive',
                      onPress: () => {
                        shouldDelete = true;
                        onDelete(comment.id);
                      },
                    },
                  ]);
                  return;
                }
                
                if (shouldDelete) {
                  onDelete(comment.id);
                }
              }}
            >
              <Text style={styles.deleteButtonText}>삭제</Text>
            </TouchableOpacity>
          )}
        </View>
        {/* 대댓글 렌더링 (무한 depth 지원) */}
        {comment.replies && Array.isArray(comment.replies) && comment.replies.length > 0 && (
          <View style={styles.repliesContainer}>
            {comment.replies.map((reply) => {
              if (!reply || !reply.id) return null;
              return renderComment(reply, true);
            })}
          </View>
        )}
      </View>
    );
  };

  if (!comments || !Array.isArray(comments) || comments.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {comments.map((comment) => {
        if (!comment || !comment.id) {
          console.warn('유효하지 않은 댓글:', comment);
          return null;
        }
        return renderComment(comment);
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  comment: {
    padding: spacing.md,
    backgroundColor: colors.background.primary,
    borderRadius: layout.borderRadiusSmall,
  },
  replyComment: {
    marginLeft: spacing.lg,
    backgroundColor: colors.background.secondary,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  commentAuthor: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  commentDate: {
    ...typography.caption,
    color: colors.text.light,
  },
  commentContent: {
    ...typography.bodySmall,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  replyButton: {
    alignSelf: 'flex-start',
  },
  replyButtonText: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  replyButtonActive: {
    color: colors.accent.primary,
    fontWeight: '600',
  },
  deleteButton: {
    alignSelf: 'flex-start',
  },
  deleteButtonText: {
    ...typography.caption,
    color: '#F5A090', // 밝은 빨간색 (어두운 배경에서 잘 보이도록)
    fontWeight: '600',
  },
  repliesContainer: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  deletedText: {
    ...typography.bodySmall,
    color: colors.text.disabled,
    fontStyle: 'italic',
  },
});
