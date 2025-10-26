"use client";

import { useEffect, useRef, useCallback } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ThreeSceneProps } from "@/types";
import { floorsData } from "@data";

// Define the type for our camera data
import cameraData from "../../../../public/camera.json";

const MODEL_POSITION = new THREE.Vector3(0, 0, 0);
const CAMERA_ASPECT_RATIO = 2048 / 2048;
const DRAG_THRESHOLD = 5;

const isTouchDevice = typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0);

export const ThreeScene = ({ isLoading360, selectedFloor, setSelectedFloor, setSelectedApartament, setIsOpenFloorPanel }: ThreeSceneProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const modelGroupRef = useRef<THREE.Group | null>(null);
    const raycasterRef = useRef(new THREE.Raycaster());
    const mouseRef = useRef(new THREE.Vector2());
    const hoveredObjectRef = useRef<THREE.Mesh | null>(null);
    const isLoading360Ref = useRef(isLoading360);

    const isDraggingRef = useRef(false);
    const mouseStartXRef = useRef(0);
    const mouseStartYRef = useRef(0);
    const totalImagesRef = useRef(cameraData.frames.length);
    const isUpdatingCameraRef = useRef(false);

    // Цвета для выделения
    const HOVER_COLOR = new THREE.Color("#4A90E2"); // мягкий синий
    const ACTIVE_COLOR = new THREE.Color("#0074D9"); // ярко-синий

    const resetHoveredObject = () => {
        const hovered = hoveredObjectRef.current;
        if (hovered && hovered.userData?.defaultMaterial) {
            hovered.material = hovered.userData.defaultMaterial;
            hoveredObjectRef.current = null;
        }
    };

    const activeObjectRef = useRef<THREE.Mesh | null>(null);

    const handleObjectClick = (object: THREE.Object3D) => {
        const floor = floorsData.find((f) => 
            f.apartaments.some(apt => apt.occluder === object.name)
        );

        if (!floor) return;

        const apartment = floor.apartaments.find(apt => apt.occluder === object.name);

        if (!apartment) return;

        resetHoveredObject();

        // Выделить кликнутый объект ярко-синим
        if ((object as THREE.Mesh).isMesh && (object as THREE.Mesh).userData?.activeMaterial) {
            (object as THREE.Mesh).material = (object as THREE.Mesh).userData.activeMaterial;
            activeObjectRef.current = object as THREE.Mesh;
        }
        
        setSelectedFloor(floor);
        setSelectedApartament(apartment);
        setIsOpenFloorPanel(true);
    };

    const handlePointerMove = useCallback((clientX: number, clientY: number) => {
        if (!rendererRef.current || !cameraRef.current || !modelGroupRef.current || isLoading360Ref.current) {
            return;
        }

        const rect = rendererRef.current.domElement.getBoundingClientRect();
        mouseRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        mouseRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;

        raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
        const intersects = raycasterRef.current.intersectObjects(modelGroupRef.current.children, true);

        // ignore occluder when the name is "IGNORE"
        if (intersects.length > 0 && intersects[0].object.name === "IGNORE") {
            return;
        }

        if (hoveredObjectRef.current) {
            const prev = hoveredObjectRef.current;
            if (prev.userData?.defaultMaterial) {
                prev.material = prev.userData.defaultMaterial;
            }
            hoveredObjectRef.current = null;
        }

        if (intersects.length > 0) {
            const mesh = intersects[0].object as THREE.Mesh;
            if (mesh.userData?.hoverMaterial) {
                mesh.material = mesh.userData.hoverMaterial;
                hoveredObjectRef.current = mesh;
            }
        }
    }, []);

    const handleMouseMove = useCallback(
        (e: MouseEvent) => {
            if (!isDraggingRef.current) {
                const dx = e.clientX - mouseStartXRef.current;
                const dy = e.clientY - mouseStartYRef.current;
                if (Math.sqrt(dx * dx + dy * dy) > DRAG_THRESHOLD) {
                    isDraggingRef.current = true;
                }
            }
            handlePointerMove(e.clientX, e.clientY);
        },
        [handlePointerMove]
    );

    const handleTouchMove = useCallback((e: TouchEvent) => {
        if (isLoading360Ref.current) return;

        if (e.touches.length === 1) {
            const dx = e.touches[0].clientX - mouseStartXRef.current;
            const dy = e.touches[0].clientY - mouseStartYRef.current;
            if (Math.sqrt(dx * dx + dy * dy) > DRAG_THRESHOLD) {
                isDraggingRef.current = true;
                // Reset hover effect when dragging starts
                resetHoveredObject();
            }
        }
    }, []);

    const handleMouseDown = useCallback((e: MouseEvent) => {
        isDraggingRef.current = false;
        mouseStartXRef.current = e.clientX;
        mouseStartYRef.current = e.clientY;
    }, []);

    const handleTouchStart = useCallback((e: TouchEvent) => {
        if (isLoading360Ref.current) return;

        if (e.touches.length === 1) {
            const clientX = e.touches[0].clientX;
            const clientY = e.touches[0].clientY;
            isDraggingRef.current = false;
            mouseStartXRef.current = clientX;
            mouseStartYRef.current = clientY;
            // Reset hover effect on touch start
            resetHoveredObject();
        }
    }, []);

    const handleClick = useCallback((e: MouseEvent | TouchEvent) => {
        if (isDraggingRef.current || isLoading360Ref.current) return;

        const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
        const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

        if (!rendererRef.current || !cameraRef.current || !modelGroupRef.current) return;

        const rect = rendererRef.current.domElement.getBoundingClientRect();
        mouseRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        mouseRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;

        raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
        const intersects = raycasterRef.current.intersectObjects(modelGroupRef.current.children, true);

        if (intersects.length > 0) {
            const clickedObject = intersects[0].object;
            if (clickedObject.userData?.info) {
                handleObjectClick(clickedObject);
            }
        }
    }, []);

    const updateCameraPosition = () => {
        if (isUpdatingCameraRef.current) return;
        isUpdatingCameraRef.current = true;

        const viewer = window.CI360;

        if (viewer?.getActiveIndexByID && cameraRef.current) {
            const index = viewer.getActiveIndexByID("product-360");

            if (index !== undefined) {
                // Get the camera frame data from our JSON
                const frame = cameraData.frames[index];
                if (frame) {
                    // Update camera position
                    const converted_position = new THREE.Vector3(
                        frame.position.x * 0.01,
                        frame.position.z * 0.01,
                        -frame.position.y * 0.01
                    );
                    cameraRef.current.position.copy(converted_position);

                    // Update camera direction
                    const converted_direction = new THREE.Vector3(
                        frame.direction.x,
                        frame.direction.z,
                        -frame.direction.y
                    );

                    const lookAtPoint = new THREE.Vector3().subVectors(
                        converted_position,
                        converted_direction
                    );
                    cameraRef.current.lookAt(lookAtPoint);

                    // Update FOV
                    const verticalFOV = THREE.MathUtils.radToDeg(
                        2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(frame.fov / 2) / CAMERA_ASPECT_RATIO))
                    );
                    cameraRef.current.fov = verticalFOV;
                    cameraRef.current.updateProjectionMatrix();
                }
            }
        }

        isUpdatingCameraRef.current = false;
    };

    const animate = () => {
        requestAnimationFrame(animate);
        updateCameraPosition();
        if (rendererRef.current && sceneRef.current && cameraRef.current) {
            rendererRef.current.render(sceneRef.current, cameraRef.current);
        }
    };

    useEffect(() => {
        isLoading360Ref.current = isLoading360;
    }, [isLoading360]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const scene = new THREE.Scene();
        sceneRef.current = scene;

        // Initialize camera with first frame's FOV
        const initialFOV = cameraData.frames[0].fov;
        const verticalFOV = THREE.MathUtils.radToDeg(
            2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(initialFOV / 2) / CAMERA_ASPECT_RATIO))
        );
        const camera = new THREE.PerspectiveCamera(verticalFOV, container.clientWidth / container.clientHeight, 0.1, 1000);
        cameraRef.current = camera;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        container.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        const modelGroup = new THREE.Group();
        scene.add(modelGroup);
        modelGroupRef.current = modelGroup;

        const loader = new GLTFLoader();

        loader.load("/models/ocluders.glb", (gltf) => {
            const model = gltf.scene;
            const originalColor = new THREE.Color("#000");

            model.traverse((child) => {
                if ((child as THREE.Mesh).isMesh) {
                    const mesh = child as THREE.Mesh;

                    const occluderMaterial = new THREE.MeshBasicMaterial({
                        color: originalColor,
                        transparent: false,
                        opacity: 1.0,
                        depthWrite: true,
                        depthTest: true,
                        colorWrite: false,
                        side: THREE.DoubleSide,
                    });

                    const hoverMaterial = new THREE.MeshBasicMaterial({
                        color: HOVER_COLOR,
                        transparent: true,
                        opacity: 0.4,
                        depthWrite: false,
                        depthTest: true,
                        side: THREE.FrontSide,
                        blending: THREE.NoBlending,
                    });

                    const activeMaterial = new THREE.MeshBasicMaterial({
                        color: ACTIVE_COLOR,
                        transparent: true,
                        opacity: 0.6,
                        depthWrite: false,
                        depthTest: true,
                        side: THREE.FrontSide,
                        blending: THREE.NoBlending,
                    });

                    // Set the active material by default
                    mesh.material = occluderMaterial;
                    mesh.renderOrder = 999;

                    mesh.userData = {
                        info: "Occluder",
                        defaultMaterial: occluderMaterial,
                        hoverMaterial: hoverMaterial,
                        activeMaterial: activeMaterial,
                    };
                }
            });

            model.position.copy(MODEL_POSITION);
            modelGroup.add(model);
        });

        const getTotalImages = () => {
            const viewer = document.querySelector(".cloudimage-360");
            totalImagesRef.current = parseInt(viewer?.getAttribute("data-amount-x") || "36");
        };

        setTimeout(getTotalImages, 100);
        animate();

        window.addEventListener("resize", () => renderer.setSize(container.clientWidth, container.clientHeight));

        return () => {
            window.removeEventListener("resize", () => renderer.setSize(container.clientWidth, container.clientHeight));
            if (rendererRef.current) rendererRef.current.dispose();
        };
    }, []);

    useEffect(() => {
        const enable = !selectedFloor;

        if (enable) {
            window.addEventListener("mousedown", handleMouseDown);
            window.addEventListener("click", handleClick);
            window.addEventListener("touchstart", handleTouchStart, { passive: false });
            window.addEventListener("touchmove", handleTouchMove, { passive: false });
            window.addEventListener("touchend", handleTouchEnd, { passive: false });
            if (!isTouchDevice) {
                window.addEventListener("mousemove", handleMouseMove);
            }
        } else {
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mousedown", handleMouseDown);
            window.removeEventListener("click", handleClick);
            window.removeEventListener("touchstart", handleTouchStart);
            window.removeEventListener("touchmove", handleTouchMove);
            window.removeEventListener("touchend", handleTouchEnd);
            resetHoveredObject();
        }

        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mousedown", handleMouseDown);
            window.removeEventListener("click", handleClick);
            window.removeEventListener("touchstart", handleTouchStart);
            window.removeEventListener("touchmove", handleTouchMove);
            window.removeEventListener("touchend", handleTouchEnd);
        };
    }, [selectedFloor]);

    const handleTouchEnd = (e: TouchEvent) => {
        if (isLoading360Ref.current) return;

        if (e.changedTouches.length === 1 && !isDraggingRef.current) {
            const clientX = e.changedTouches[0].clientX;
            const clientY = e.changedTouches[0].clientY;
            if (!rendererRef.current || !cameraRef.current || !modelGroupRef.current) return;
            const rect = rendererRef.current.domElement.getBoundingClientRect();
            mouseRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
            mouseRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;
            raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
            const intersects = raycasterRef.current.intersectObjects(modelGroupRef.current.children, true);
            if (intersects.length > 0) {
                const clickedObject = intersects[0].object;
                if (clickedObject.userData?.info) {
                    handleObjectClick(clickedObject);
                }
            }
        }
    };

    // Новый useEffect для сброса activeObjectRef при закрытии панели
    useEffect(() => {
        if (selectedFloor === null && activeObjectRef.current && activeObjectRef.current.userData?.defaultMaterial) {
            activeObjectRef.current.material = activeObjectRef.current.userData.defaultMaterial;
            activeObjectRef.current = null;
        }
    }, [selectedFloor]);

    return <div ref={containerRef} id="threejs-container" className="w-full h-full" />;
};
