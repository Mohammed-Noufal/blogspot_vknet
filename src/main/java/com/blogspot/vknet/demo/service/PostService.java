package com.blogspot.vknet.demo.service;

import com.blogspot.vknet.demo.dto.PostRequest;
import com.blogspot.vknet.demo.dto.PostResponse;
import com.blogspot.vknet.demo.entity.Post;
import com.blogspot.vknet.demo.entity.User;
import com.blogspot.vknet.demo.exception.BadRequestException;
import com.blogspot.vknet.demo.exception.ResourceNotFoundException;
import com.blogspot.vknet.demo.repository.PostRepository;
import com.blogspot.vknet.demo.repository.UserRepository;
import com.blogspot.vknet.demo.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class PostService {

    private final PostRepository postRepository;
    private final UserRepository userRepository;

    public PostService(PostRepository postRepository, UserRepository userRepository) {
        this.postRepository = postRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public PostResponse createPost(PostRequest request, UserPrincipal currentUser) {
        User author = userRepository.findByUsername(currentUser.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", currentUser.getUsername()));

        Post post = new Post();
        post.setTitle(request.title());
        post.setContent(request.content());
        post.setAuthor(author);
        Post saved = postRepository.save(post);

        return mapPostResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<PostResponse> getAllPosts(int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        return postRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(this::mapPostResponse);
    }

    @Transactional(readOnly = true)
    public PostResponse getPostById(Long postId) {
        return postRepository.findById(postId)
                .map(this::mapPostResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));
    }

    @Transactional
    public PostResponse updatePost(Long postId, PostRequest request, UserPrincipal currentUser) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));
        authorizeOwnerOrAdmin(post.getAuthor().getId(), currentUser);

        post.setTitle(request.title());
        post.setContent(request.content());
        Post updated = postRepository.save(post);
        return mapPostResponse(updated);
    }

    @Transactional
    public void deletePost(Long postId, UserPrincipal currentUser) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));
        authorizeOwnerOrAdmin(post.getAuthor().getId(), currentUser);
        postRepository.delete(post);
    }

    private void authorizeOwnerOrAdmin(Long ownerId, UserPrincipal currentUser) {
        boolean isAdmin = currentUser.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_ADMIN"));
        if (!currentUser.getId().equals(ownerId) && !isAdmin) {
            throw new BadRequestException("You are not authorized to modify this resource.");
        }
    }

    private PostResponse mapPostResponse(Post post) {
        long commentCount = post.getComments() == null ? 0 : post.getComments().size();
        return new PostResponse(
                post.getId(),
                post.getTitle(),
                post.getContent(),
                post.getAuthor().getUsername(),
                post.getCreatedAt(),
                post.getUpdatedAt(),
                commentCount
        );
    }
}
