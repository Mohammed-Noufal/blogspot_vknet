package com.blogspot.vknet.demo.controller;

import com.blogspot.vknet.demo.dto.ApiResponse;
import com.blogspot.vknet.demo.dto.CommentRequest;
import com.blogspot.vknet.demo.dto.CommentResponse;
import com.blogspot.vknet.demo.security.UserPrincipal;
import com.blogspot.vknet.demo.service.CommentService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/posts/{postId}/comments")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @PostMapping
    public ResponseEntity<CommentResponse> addComment(@PathVariable Long postId,
                                                      @Valid @RequestBody CommentRequest request,
                                                      @AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(commentService.addComment(postId, request, currentUser));
    }

    @GetMapping
    public ResponseEntity<Page<CommentResponse>> getComments(@PathVariable Long postId,
                                                              @RequestParam(defaultValue = "0") int page,
                                                              @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(commentService.getComments(postId, page, size));
    }

    @PutMapping("/{commentId}")
    public ResponseEntity<CommentResponse> updateComment(@PathVariable Long postId,
                                                         @PathVariable Long commentId,
                                                         @Valid @RequestBody CommentRequest request,
                                                         @AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(commentService.updateComment(postId, commentId, request, currentUser));
    }

    @DeleteMapping("/{commentId}")
    public ResponseEntity<ApiResponse> deleteComment(@PathVariable Long postId,
                                                     @PathVariable Long commentId,
                                                     @AuthenticationPrincipal UserPrincipal currentUser) {
        commentService.deleteComment(postId, commentId, currentUser);
        return ResponseEntity.ok(new ApiResponse("success", "Comment deleted successfully."));
    }
}
