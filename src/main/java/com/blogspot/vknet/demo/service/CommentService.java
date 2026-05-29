package com.blogspot.vknet.demo.service;

import com.blogspot.vknet.demo.dto.CommentRequest;
import com.blogspot.vknet.demo.dto.CommentResponse;
import com.blogspot.vknet.demo.entity.Comment;
import com.blogspot.vknet.demo.entity.Post;
import com.blogspot.vknet.demo.entity.User;
import com.blogspot.vknet.demo.exception.BadRequestException;
import com.blogspot.vknet.demo.exception.ResourceNotFoundException;
import com.blogspot.vknet.demo.repository.CommentRepository;
import com.blogspot.vknet.demo.repository.PostRepository;
import com.blogspot.vknet.demo.repository.UserRepository;
import com.blogspot.vknet.demo.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final PostRepository postRepository;
    private final UserRepository userRepository;

    public CommentService(CommentRepository commentRepository,
                          PostRepository postRepository,
                          UserRepository userRepository) {
        this.commentRepository = commentRepository;
        this.postRepository = postRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CommentResponse addComment(Long postId, CommentRequest request, UserPrincipal currentUser) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        User author = userRepository.findByUsername(currentUser.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", currentUser.getUsername()));

        Comment comment = new Comment();
        comment.setContent(request.content());
        comment.setPost(post);
        comment.setAuthor(author);

        Comment saved = commentRepository.save(comment);
        return mapCommentResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<CommentResponse> getComments(Long postId, int page, int size) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));
        Pageable pageable = PageRequest.of(page, size);
        return commentRepository.findByPostOrderByCreatedAtDesc(post, pageable)
                .map(this::mapCommentResponse);
    }

    @Transactional
    public CommentResponse updateComment(Long postId, Long commentId, CommentRequest request, UserPrincipal currentUser) {
        Comment comment = findValidComment(postId, commentId);
        authorizeOwnerOrAdmin(comment.getAuthor().getId(), currentUser);

        comment.setContent(request.content());
        return mapCommentResponse(commentRepository.save(comment));
    }

    @Transactional
    public void deleteComment(Long postId, Long commentId, UserPrincipal currentUser) {
        Comment comment = findValidComment(postId, commentId);
        authorizeOwnerOrAdmin(comment.getAuthor().getId(), currentUser);
        commentRepository.delete(comment);
    }

    private Comment findValidComment(Long postId, Long commentId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));
        return commentRepository.findById(commentId)
                .filter(comment -> comment.getPost().getId().equals(post.getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Comment", "id", commentId));
    }

    private void authorizeOwnerOrAdmin(Long ownerId, UserPrincipal currentUser) {
        boolean isAdmin = currentUser.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_ADMIN"));
        if (!currentUser.getId().equals(ownerId) && !isAdmin) {
            throw new BadRequestException("You are not authorized to modify this resource.");
        }
    }

    private CommentResponse mapCommentResponse(Comment comment) {
        return new CommentResponse(
                comment.getId(),
                comment.getContent(),
                comment.getAuthor().getUsername(),
                comment.getCreatedAt(),
                comment.getUpdatedAt()
        );
    }
}
