import * as THREE from 'three';
import type {
  InteractiveTarget,
  MemoryShard,
  MinimapState,
  PlayerProgress,
  RealmData,
} from '../types/game';
import { soundEngine } from './audio';

export interface WorldCallbacks {
  onNearbyTargetChange: (target: InteractiveTarget | null) => void;
  onInteractTarget: (target: InteractiveTarget) => void;
  onCollectShard: (shard: MemoryShard) => void;
  onMinimapUpdate: (state: MinimapState) => void;
}

interface DataPacket {
  mesh: THREE.Mesh;
  curve: THREE.QuadraticBezierCurve3;
  t: number;
  speed: number;
}

interface ParticleBurst {
  points: THREE.Points;
  velocities: Float32Array;
  life: number;
}

interface InteractableObject {
  target: InteractiveTarget;
  root: THREE.Group;
  clickMeshes: THREE.Object3D[];
  ringMesh?: THREE.Mesh;
  crystalMesh?: THREE.Object3D;
  statusLight?: THREE.PointLight;
}

interface ShardObject {
  shard: MemoryShard;
  mesh: THREE.Group;
  collected: boolean;
}

export class World3D {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private rafId = 0;

  // Groups
  private realmGroup = new THREE.Group();
  private playerGroup = new THREE.Group();
  private droneGroup = new THREE.Group();
  private droneCoreMat!: THREE.MeshStandardMaterial;

  // Avatar limbs for walk animation
  private leftLeg!: THREE.Mesh;
  private rightLeg!: THREE.Mesh;
  private leftArm!: THREE.Mesh;
  private rightArm!: THREE.Mesh;
  private jetpackGlow!: THREE.Mesh;

  // World state
  private currentRealm: RealmData | null = null;
  private interactables: InteractableObject[] = [];
  private shards: ShardObject[] = [];
  private dataPackets: DataPacket[] = [];
  private centerpieceAnimables: Array<(t: number, dt: number) => void> = [];
  private bursts: ParticleBurst[] = [];
  private portalVortexMesh: THREE.Mesh | null = null;
  private portalRingMat: THREE.MeshStandardMaterial | null = null;

  // Player physics & movement
  private playerPos = new THREE.Vector3(0, 0, 21);
  private playerVelY = 0;
  private playerYaw = Math.PI; // facing -Z (north toward monument & portal)
  private isGrounded = true;
  private walkPhase = 0;
  private autoWalkTarget: { pos: THREE.Vector3; target?: InteractiveTarget } | null = null;

  // Camera controls
  private camYaw = 0; // 0 means camera behind player looking toward -Z
  private camPitch = 0.34;
  private camDist = 10.5;
  private firstPerson = false;
  private isDragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state
  private keys = new Set<string>();
  private paused = false;
  private dueReviewAlert = false;
  private lastNearbyId: string | null = null;
  private minimapThrottle = 0;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();

  // Arena radius
  private readonly ARENA_RADIUS = 33.5;

  constructor(container: HTMLElement, callbacks: WorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      60,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      400
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    this.scene.add(this.realmGroup);
    this.buildPlayerAvatar();
    this.buildAuraDrone();
    this.bindEvents();
    this.animate();
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.isDragging = false;
    }
  }

  public setDueReviewAlert(hasDue: boolean) {
    this.dueReviewAlert = hasDue;
  }

  public toggleCameraMode(): boolean {
    this.firstPerson = !this.firstPerson;
    this.playerGroup.visible = !this.firstPerson;
    return this.firstPerson;
  }

  public isFirstPerson(): boolean {
    return this.firstPerson;
  }

  public loadRealm(realm: RealmData, progress: PlayerProgress) {
    this.currentRealm = realm;

    // Dispose old realm meshes
    this.clearRealmGroup();

    // Reset player spawn at south arrival pad facing north (-Z)
    this.playerPos.set(0, 0, 22);
    this.playerVelY = 0;
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.34;
    this.autoWalkTarget = null;
    this.lastNearbyId = null;
    this.callbacks.onNearbyTargetChange(null);

    // Atmosphere
    this.scene.background = new THREE.Color(realm.theme.skyTop);
    this.scene.fog = new THREE.FogExp2(realm.theme.fogColor, 0.0115);

    this.buildSkyAndLights(realm);
    this.buildArenaFloor(realm);
    this.buildCenterpieceMonument(realm);
    this.buildBeacons(realm, progress);
    this.buildLabConsole(realm, progress);
    if (realm.spiralEcho) {
      this.buildSpiralEcho(realm, progress);
    }
    this.buildPortal(realm, progress);
    this.buildShards(realm, progress);
    this.buildBillboards(realm);
    this.buildDataPackets(realm);
  }

  public syncProgress(progress: PlayerProgress) {
    if (!this.currentRealm) return;

    const syncedSet = new Set(progress.syncedBeaconIds);
    const collectedSet = new Set(progress.collectedShardIds);
    const labDone = progress.completedLabRealmIds.includes(this.currentRealm.id);
    const allBeaconsDone = this.currentRealm.beacons.every((b) => syncedSet.has(b.id));
    const portalReady = allBeaconsDone && labDone;

    for (const item of this.interactables) {
      if (item.target.kind === 'beacon') {
        const done = syncedSet.has(item.target.id);
        item.target.completed = done;
        if (done) {
          item.target.subtitle = '✓ Synced — Press E to Review & Reinforce';
        }
        if (item.ringMesh) {
          const mat = item.ringMesh.material as THREE.MeshStandardMaterial;
          mat.color.set(done ? '#10b981' : this.currentRealm.theme.primaryColor);
          mat.emissive.set(done ? '#10b981' : this.currentRealm.theme.primaryColor);
        }
        if (item.statusLight) {
          item.statusLight.color.set(done ? '#10b981' : this.currentRealm.theme.primaryColor);
        }
      } else if (item.target.kind === 'lab') {
        item.target.completed = labDone;
        if (labDone) {
          item.target.subtitle = '✓ Lab Verified — Press E to Replay Simulation';
        }
        if (item.ringMesh) {
          const mat = item.ringMesh.material as THREE.MeshStandardMaterial;
          mat.color.set(labDone ? '#10b981' : this.currentRealm.theme.secondaryColor);
          mat.emissive.set(labDone ? '#10b981' : this.currentRealm.theme.secondaryColor);
        }
      } else if (item.target.kind === 'echo') {
        const done = progress.completedEchoIds.includes(item.target.id);
        item.target.completed = done;
      } else if (item.target.kind === 'portal') {
        item.target.locked = !portalReady;
        item.target.completed = progress.completedRealmIds.includes(this.currentRealm.id);
        item.target.subtitle = item.target.completed
          ? '✓ Gate Conquered — Press E to Replay Mastery Trial'
          : portalReady
          ? 'PORTAL UNLOCKED — Press E to Start Mastery Trial (≥80%)!'
          : 'Synchronize all Beacons & complete the Lab first';
        if (this.portalRingMat) {
          const col = portalReady ? '#22d3ee' : '#f43f5e';
          this.portalRingMat.color.set(col);
          this.portalRingMat.emissive.set(col);
        }
        if (this.portalVortexMesh) {
          const vMat = this.portalVortexMesh.material as THREE.MeshBasicMaterial;
          vMat.color.set(portalReady ? '#22d3ee' : '#881337');
          vMat.opacity = portalReady ? 0.52 : 0.18;
        }
      }
    }

    for (const s of this.shards) {
      if (collectedSet.has(s.shard.id) && !s.collected) {
        s.collected = true;
        s.mesh.visible = false;
      }
    }
  }

  public walkToTargetById(id: string) {
    const found = this.interactables.find((i) => i.target.id === id);
    if (found) {
      this.autoWalkTarget = {
        pos: new THREE.Vector3(...found.target.position),
        target: found.target,
      };
    }
  }

  private clearRealmGroup() {
    while (this.realmGroup.children.length > 0) {
      const child = this.realmGroup.children[0];
      this.realmGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
    }
    this.interactables = [];
    this.shards = [];
    this.dataPackets = [];
    this.centerpieceAnimables = [];
    this.bursts = [];
    this.portalVortexMesh = null;
    this.portalRingMat = null;
  }

  private buildPlayerAvatar() {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.45,
      roughness: 0.3,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.9,
      metalness: 0.3,
      roughness: 0.2,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.6,
      roughness: 0.4,
    });

    // Legs
    const legGeo = new THREE.CapsuleGeometry(0.16, 0.55, 6, 10);
    this.leftLeg = new THREE.Mesh(legGeo, darkMat);
    this.leftLeg.position.set(-0.22, 0.48, 0);
    this.rightLeg = new THREE.Mesh(legGeo, darkMat);
    this.rightLeg.position.set(0.22, 0.48, 0);
    this.playerGroup.add(this.leftLeg, this.rightLeg);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.44), bodyMat);
    torso.position.set(0, 1.32, 0);
    this.playerGroup.add(torso);

    // Chest reactor core
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), accentMat);
    chestCore.position.set(0, 1.4, 0.24);
    this.playerGroup.add(chestCore);

    // Jetpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.24), darkMat);
    pack.position.set(0, 1.36, -0.32);
    this.playerGroup.add(pack);

    const glowMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.65,
    });
    this.jetpackGlow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 8), glowMat);
    this.jetpackGlow.rotation.x = Math.PI;
    this.jetpackGlow.position.set(0, 0.88, -0.32);
    this.playerGroup.add(this.jetpackGlow);

    // Arms
    const armGeo = new THREE.CapsuleGeometry(0.13, 0.52, 6, 10);
    this.leftArm = new THREE.Mesh(armGeo, bodyMat);
    this.leftArm.position.set(-0.54, 1.3, 0);
    this.rightArm = new THREE.Mesh(armGeo, bodyMat);
    this.rightArm.position.set(0.54, 1.3, 0);
    this.playerGroup.add(this.leftArm, this.rightArm);

    // Head + Glowing Visor
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), bodyMat);
    head.position.set(0, 2.08, 0);
    this.playerGroup.add(head);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.16, 0.24),
      accentMat
    );
    visor.position.set(0, 2.1, 0.22);
    this.playerGroup.add(visor);

    // Subtle ground aura ring under avatar
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 24),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    this.playerGroup.add(ring);

    this.scene.add(this.playerGroup);
  }

  private buildAuraDrone() {
    this.droneCoreMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.4,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), this.droneCoreMat);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.03, 10, 24),
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#38bdf8',
        emissiveIntensity: 0.6,
      })
    );
    halo.rotation.x = Math.PI / 2.6;
    this.droneGroup.add(core, halo);
    this.scene.add(this.droneGroup);
  }

  private buildSkyAndLights(realm: RealmData) {
    // Hemisphere & Directional lights
    const hemi = new THREE.HemisphereLight('#c7d2fe', realm.theme.floorColor, 0.95);
    this.realmGroup.add(hemi);

    const dir = new THREE.DirectionalLight('#ffffff', 1.15);
    dir.position.set(22, 42, 18);
    this.realmGroup.add(dir);

    const fill = new THREE.DirectionalLight(realm.theme.primaryColor, 0.7);
    fill.position.set(-24, 18, -20);
    this.realmGroup.add(fill);

    // Starfield dome
    const starCount = 700;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 110 + Math.random() * 90;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.48;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 6;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#e0f2fe',
      size: 0.85,
      transparent: true,
      opacity: 0.85,
    });
    const stars = new THREE.Points(starGeo, starMat);
    this.realmGroup.add(stars);
    this.centerpieceAnimables.push((t) => {
      stars.rotation.y = t * 0.008;
    });

    // Distant floating horizon skyline towers (world immersion)
    const skylineMat = new THREE.MeshStandardMaterial({
      color: realm.theme.floorColor,
      emissive: realm.theme.primaryColor,
      emissiveIntensity: 0.14,
      metalness: 0.7,
      roughness: 0.35,
    });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const dist = 56 + (i % 3) * 14;
      const h = 14 + (i % 5) * 9;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.5, h, 3.5), skylineMat);
      tower.position.set(Math.cos(ang) * dist, h / 2 - 12, Math.sin(ang) * dist);
      this.realmGroup.add(tower);
    }
  }

  private buildArenaFloor(realm: RealmData) {
    // Main octagonal floating tech platform
    const floorGeo = new THREE.CylinderGeometry(36, 33, 2.2, 32);
    const floorMat = new THREE.MeshStandardMaterial({
      color: realm.theme.floorColor,
      metalness: 0.55,
      roughness: 0.45,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -1.1;
    this.realmGroup.add(floor);

    // Glowing architectural grid overlay
    const grid = new THREE.GridHelper(68, 34, realm.theme.primaryColor, realm.theme.gridColor);
    grid.position.y = 0.02;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.32;
    this.realmGroup.add(grid);

    // Concentric glowing data circuit rings on the floor
    [8, 18, 28, 34.5].forEach((radius, idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.12, radius + 0.12, 64),
        new THREE.MeshBasicMaterial({
          color: idx % 2 === 0 ? realm.theme.primaryColor : realm.theme.secondaryColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: idx === 3 ? 0.7 : 0.3,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      this.realmGroup.add(ring);
    });

    // Illuminated walkway from spawn (0, 22) -> Lab (0, -4) -> Portal (0, -28)
    const walkway = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 52),
      new THREE.MeshStandardMaterial({
        color: '#111827',
        emissive: realm.theme.primaryColor,
        emissiveIntensity: 0.14,
        roughness: 0.3,
        metalness: 0.5,
      })
    );
    walkway.rotation.x = -Math.PI / 2;
    walkway.position.set(0, 0.035, -3);
    this.realmGroup.add(walkway);

    // Perimeter light pylons (12 around edge)
    const pylonMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.7,
      roughness: 0.25,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: realm.theme.accentColor,
      emissive: realm.theme.accentColor,
      emissiveIntensity: 1.3,
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const x = Math.cos(a) * 34.4;
      const z = Math.sin(a) * 34.4;
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4.2, 6), pylonMat);
      pylon.position.set(x, 2.1, z);
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), capMat);
      cap.position.set(x, 4.6, z);
      this.realmGroup.add(pylon, cap);
    }
  }

  private buildCenterpieceMonument(realm: RealmData) {
    const center = new THREE.Group();
    center.position.set(0, 0, -14);
    this.realmGroup.add(center);

    const pColor = new THREE.Color(realm.theme.primaryColor);
    const sColor = new THREE.Color(realm.theme.secondaryColor);
    const aColor = new THREE.Color(realm.theme.accentColor);

    const glowMat = (col: THREE.Color, intensity = 1.1) =>
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: intensity,
        metalness: 0.35,
        roughness: 0.2,
      });

    const glassMat = (col: THREE.Color) =>
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.42,
        metalness: 0.2,
        roughness: 0.1,
      });

    // Monument pedestal
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 5.4, 0.8, 8),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.3 })
    );
    base.position.y = 0.4;
    center.add(base);

    const light = new THREE.PointLight(pColor, 22, 34);
    light.position.set(0, 7, 0);
    center.add(light);

    const style = realm.theme.architectureStyle;

    if (style === 'three-layer-spire') {
      // Iconic 3-Layer Spire (Resource, Service, Business) + Vertical I1/I2/I3 Beam
      const tiers = [
        { y: 2.5, r: 3.4, col: pColor, label: 'RESOURCE OPS' },
        { y: 6.2, r: 2.7, col: sColor, label: 'SERVICE OPS' },
        { y: 9.8, r: 2.0, col: aColor, label: 'BUSINESS OPS' },
      ];
      tiers.forEach((tier, idx) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(tier.r, tier.r, 0.9, 6), glassMat(tier.col));
        disc.position.y = tier.y;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(tier.r + 0.12, 0.08, 10, 32), glowMat(tier.col, 1.4));
        rim.rotation.x = Math.PI / 2;
        rim.position.y = tier.y;
        center.add(disc, rim);
        this.centerpieceAnimables.push((t) => {
          disc.rotation.y = t * (0.22 + idx * 0.1) * (idx % 2 === 0 ? 1 : -1);
        });
      });
      // Vertical Intent I1/I2/I3 Pillar
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 12, 12), glowMat(aColor, 1.8));
      beam.position.y = 6.2;
      center.add(beam);
      // Floating K&I Knowledge Sphere beside spire
      const kiOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), glowMat(sColor, 1.3));
      kiOrb.position.set(5.4, 6.2, 0);
      center.add(kiOrb);
      this.centerpieceAnimables.push((t) => {
        kiOrb.rotation.y = t * 0.8;
        kiOrb.position.y = 6.2 + Math.sin(t * 2) * 0.45;
      });
    } else if (style === 'closed-loop-foundry') {
      // Three giant intersecting rotating Closed-Loop Torus Rings
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.18, 12, 48), glowMat(pColor, 1.5));
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.15, 12, 48), glowMat(sColor, 1.5));
      const r3 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.13, 12, 40), glowMat(aColor, 1.6));
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), glowMat(aColor, 2.0));
      [r1, r2, r3, core].forEach((m) => {
        m.position.y = 6.2;
        center.add(m);
      });
      this.centerpieceAnimables.push((t) => {
        r1.rotation.set(t * 0.45, t * 0.3, 0);
        r2.rotation.set(-t * 0.6, 0, t * 0.4);
        r3.rotation.set(0, t * 0.9, -t * 0.5);
        core.rotation.y = t * 1.4;
      });
    } else if (style === 'evaluation-observatory') {
      // Floating 4-Tier DIKW Pyramid + 6 ascending L0-L5 rings
      const pyramid = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5.2, 4), glassMat(aColor));
      pyramid.position.y = 6.8;
      const wire = new THREE.Mesh(
        new THREE.ConeGeometry(2.86, 5.28, 4),
        new THREE.MeshBasicMaterial({ color: '#e9d5ff', wireframe: true })
      );
      wire.position.y = 6.8;
      center.add(pyramid, wire);

      for (let lvl = 0; lvl < 6; lvl++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(3.8 - lvl * 0.42, 0.07, 8, 36),
          glowMat(lvl >= 4 ? aColor : pColor, 0.9 + lvl * 0.2)
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 1.6 + lvl * 1.25;
        center.add(ring);
      }
      this.centerpieceAnimables.push((t) => {
        pyramid.rotation.y = t * 0.5;
        wire.rotation.y = t * 0.5;
        pyramid.position.y = 6.8 + Math.sin(t * 1.6) * 0.35;
        wire.position.y = pyramid.position.y;
      });
    } else if (style === 'ontology-sanctum') {
      // 3D Floating Knowledge Graph Constellation (Nodes + RDF Triple Beams)
      const graphGroup = new THREE.Group();
      graphGroup.position.y = 6.5;
      center.add(graphGroup);
      const nodeOffsets = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(3.2, 1.5, 1.2),
        new THREE.Vector3(-3.1, 1.8, -0.8),
        new THREE.Vector3(1.6, -2.0, -2.6),
        new THREE.Vector3(-2.1, -1.5, 2.4),
        new THREE.Vector3(0.2, 3.2, -1.6),
      ];
      nodeOffsets.forEach((off, idx) => {
        const node = new THREE.Mesh(
          new THREE.SphereGeometry(idx === 0 ? 1.05 : 0.55, 16, 16),
          glowMat(idx % 2 === 0 ? pColor : sColor, 1.5)
        );
        node.position.copy(off);
        graphGroup.add(node);
        if (idx > 0) {
          const pts = [nodeOffsets[0], off];
          const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
          const line = new THREE.Line(
            lineGeo,
            new THREE.LineBasicMaterial({ color: aColor })
          );
          graphGroup.add(line);
        }
      });
      this.centerpieceAnimables.push((t) => {
        graphGroup.rotation.y = t * 0.35;
        graphGroup.rotation.x = Math.sin(t * 0.5) * 0.12;
      });
    } else if (style === 'telemetry-hub') {
      // Orbital Intent Registry Dish + Mirrored Dual Beams
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 5.5, 8), glowMat(pColor, 0.6));
      mast.position.y = 3.2;
      center.add(mast);

      const dishGroup = new THREE.Group();
      dishGroup.position.y = 6.4;
      const dish = new THREE.Mesh(
        new THREE.SphereGeometry(2.8, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
        glassMat(pColor)
      );
      dish.rotation.x = Math.PI * 0.82;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.1, 10, 32), glowMat(sColor, 1.6));
      rim.rotation.x = Math.PI * 0.32;
      rim.position.y = 0.6;
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 12), glowMat(aColor, 2.0));
      beacon.position.set(0, 1.6, 0.8);
      dishGroup.add(dish, rim, beacon);
      center.add(dishGroup);
      this.centerpieceAnimables.push((t) => {
        dishGroup.rotation.y = t * 0.65;
      });
    } else if (style === 'singularity-city') {
      // Golden-Cyan L5 Metropolis Crown
      const coreCrystal = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 0), glowMat(pColor, 1.7));
      coreCrystal.position.y = 7.4;
      const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.16, 12, 48), glowMat(sColor, 1.7));
      outerHalo.position.y = 7.4;
      const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.12, 12, 48), glowMat(aColor, 1.9));
      innerHalo.position.y = 7.4;
      center.add(coreCrystal, outerHalo, innerHalo);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.55, 6.2, 6), glassMat(i % 2 === 0 ? pColor : sColor));
        spire.position.set(Math.cos(ang) * 3.8, 3.3, Math.sin(ang) * 3.8);
        center.add(spire);
      }
      this.centerpieceAnimables.push((t) => {
        coreCrystal.rotation.y = t * 0.7;
        coreCrystal.rotation.x = t * 0.35;
        outerHalo.rotation.set(Math.PI / 3, t * 0.5, 0);
        innerHalo.rotation.set(-Math.PI / 3, -t * 0.7, t * 0.3);
      });
    } else {
      // Citadel (R1) & Intent Nexus (R5): Floating Sculpted Goal Sphere + Orbital Rings
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 1), glowMat(pColor, 1.45));
      orb.position.y = 6.2;
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.14, 10, 40), glowMat(sColor, 1.5));
      ringA.position.y = 6.2;
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 10, 36), glowMat(aColor, 1.6));
      ringB.position.y = 6.2;
      center.add(orb, ringA, ringB);
      this.centerpieceAnimables.push((t) => {
        orb.rotation.y = t * 0.6;
        orb.position.y = 6.2 + Math.sin(t * 1.8) * 0.35;
        ringA.rotation.set(t * 0.5, t * 0.35, 0);
        ringB.rotation.set(-t * 0.4, 0, t * 0.75);
      });
    }
  }

  private createFloatingLabel(title: string, subtitle: string, accentHex: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 144;
    const ctx = canvas.getContext('2d')!;

    // Rounded glass badge
    ctx.fillStyle = 'rgba(9, 14, 28, 0.88)';
    this.roundRect(ctx, 8, 8, 496, 128, 22);
    ctx.fill();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    this.roundRect(ctx, 8, 8, 496, 128, 22);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px "Space Grotesk", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 62);

    ctx.fillStyle = accentHex;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, 256, 104);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(5.4, 1.52, 1);
    return sprite;
  }

  private buildBeacons(realm: RealmData, progress: PlayerProgress) {
    const syncedSet = new Set(progress.syncedBeaconIds);

    realm.beacons.forEach((beacon) => {
      const done = syncedSet.has(beacon.id);
      const col = done ? '#10b981' : realm.theme.primaryColor;

      const group = new THREE.Group();
      group.position.set(...beacon.position);

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.4, 0.3, 6),
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.25 })
      );
      pad.position.y = 0.15;

      const ringMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.5,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 10, 32), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.35;

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.15,
          metalness: 0.25,
          roughness: 0.15,
        })
      );
      crystal.scale.set(0.75, 1.55, 0.75);
      crystal.position.y = 2.45;

      const orbitRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.35, 0.05, 8, 28),
        new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.75 })
      );
      orbitRing.position.y = 2.45;

      const light = new THREE.PointLight(col, 8, 12);
      light.position.y = 2.8;

      const label = this.createFloatingLabel(
        beacon.shortLabel,
        done ? '✓ MASTERED BEACON' : `${beacon.specRef} · [E] SYNC`,
        done ? '#34d399' : realm.theme.accentColor
      );
      label.position.y = 4.9;

      group.add(pad, ring, crystal, orbitRing, light, label);
      this.realmGroup.add(group);

      this.centerpieceAnimables.push((t) => {
        crystal.rotation.y = t * 1.1;
        crystal.position.y = 2.45 + Math.sin(t * 2.2 + beacon.position[0]) * 0.28;
        orbitRing.rotation.set(t * 0.9, t * 0.6, 0);
        orbitRing.position.y = crystal.position.y;
      });

      this.interactables.push({
        target: {
          kind: 'beacon',
          id: beacon.id,
          label: beacon.title,
          subtitle: `${beacon.specRef} — Press E to Synchronize`,
          position: beacon.position,
          completed: done,
        },
        root: group,
        clickMeshes: [pad, crystal, ring],
        ringMesh: ring,
        crystalMesh: crystal,
        statusLight: light,
      });
    });
  }

  private buildLabConsole(realm: RealmData, progress: PlayerProgress) {
    const done = progress.completedLabRealmIds.includes(realm.id);
    const col = done ? '#10b981' : realm.theme.secondaryColor;

    const group = new THREE.Group();
    group.position.set(...realm.labPosition);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.0, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.7, roughness: 0.25 })
    );
    base.position.y = 0.18;

    const ringMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.5,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.1, 10, 36), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.42;

    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.25, 1.1),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.3 })
    );
    desk.position.y = 0.9;

    const holoCube = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.15, 1.15),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.25,
        wireframe: true,
      })
    );
    holoCube.position.y = 2.45;

    const label = this.createFloatingLabel(
      'INTERACTIVE LAB',
      done ? '✓ LAB VERIFIED' : '[E] LAUNCH SIMULATION',
      done ? '#34d399' : '#38bdf8'
    );
    label.position.y = 4.4;

    group.add(base, ring, desk, holoCube, label);
    this.realmGroup.add(group);

    this.centerpieceAnimables.push((t) => {
      holoCube.rotation.set(t * 0.7, t * 1.0, 0);
      holoCube.position.y = 2.45 + Math.sin(t * 2.5) * 0.22;
    });

    this.interactables.push({
      target: {
        kind: 'lab',
        id: `lab-${realm.id}`,
        label: realm.labTitle,
        subtitle: realm.labSubtitle,
        position: realm.labPosition,
        completed: done,
      },
      root: group,
      clickMeshes: [base, desk, holoCube],
      ringMesh: ring,
    });
  }

  private buildSpiralEcho(realm: RealmData, progress: PlayerProgress) {
    const echo = realm.spiralEcho!;
    const done = progress.completedEchoIds.includes(echo.id);
    const group = new THREE.Group();
    group.position.set(...echo.position);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.85, 2.1, 0.28, 6),
      new THREE.MeshStandardMaterial({ color: '#1c1917', metalness: 0.6, roughness: 0.3 })
    );
    pad.position.y = 0.14;

    const helix = new THREE.Group();
    helix.position.y = 2.0;
    const matA = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#f59e0b',
      emissiveIntensity: 1.4,
    });
    const matB = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#38bdf8',
      emissiveIntensity: 1.4,
    });
    for (let i = 0; i < 8; i++) {
      const ang = i * 0.8;
      const y = (i - 3.5) * 0.28;
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), matA);
      s1.position.set(Math.cos(ang) * 0.7, y, Math.sin(ang) * 0.7);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), matB);
      s2.position.set(-Math.cos(ang) * 0.7, y, -Math.sin(ang) * 0.7);
      helix.add(s1, s2);
    }

    const label = this.createFloatingLabel(
      'SPIRAL ECHO',
      done ? '✓ RECALLED · REPLAYABLE' : '[E] PRIOR-REALM RECALL',
      '#fbbf24'
    );
    label.position.y = 4.3;

    group.add(pad, helix, label);
    this.realmGroup.add(group);

    this.centerpieceAnimables.push((t) => {
      helix.rotation.y = t * 1.5;
    });

    this.interactables.push({
      target: {
        kind: 'echo',
        id: echo.id,
        label: echo.title,
        subtitle: echo.subtitle,
        position: echo.position,
        completed: done,
      },
      root: group,
      clickMeshes: [pad, helix],
    });
  }

  private buildPortal(realm: RealmData, progress: PlayerProgress) {
    const syncedSet = new Set(progress.syncedBeaconIds);
    const allBeaconsDone = realm.beacons.every((b) => syncedSet.has(b.id));
    const labDone = progress.completedLabRealmIds.includes(realm.id);
    const ready = allBeaconsDone && labDone;
    const completed = progress.completedRealmIds.includes(realm.id);

    const group = new THREE.Group();
    group.position.set(...realm.portalPosition);

    const col = ready ? '#22d3ee' : '#f43f5e';
    this.portalRingMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.5,
      metalness: 0.4,
      roughness: 0.2,
    });

    const outerGate = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.34, 14, 48), this.portalRingMat);
    outerGate.position.y = 4.3;

    const framePillarL = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 5.4, 0.85),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.3 })
    );
    framePillarL.position.set(-4.1, 2.7, 0);
    const framePillarR = framePillarL.clone();
    framePillarR.position.x = 4.1;

    this.portalVortexMesh = new THREE.Mesh(
      new THREE.CircleGeometry(3.65, 36),
      new THREE.MeshBasicMaterial({
        color: ready ? '#22d3ee' : '#881337',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: ready ? 0.52 : 0.18,
      })
    );
    this.portalVortexMesh.position.y = 4.3;

    const label = this.createFloatingLabel(
      realm.id === 8 ? 'SINGULARITY GATE' : `GATE TO REALM ${realm.id + 1}`,
      completed ? '✓ GATE CONQUERED' : ready ? '[E] START MASTERY TRIAL' : 'SYNC BEACONS + LAB FIRST',
      ready ? '#22d3ee' : '#fb7185'
    );
    label.position.y = 9.3;

    group.add(outerGate, framePillarL, framePillarR, this.portalVortexMesh, label);
    this.realmGroup.add(group);

    this.centerpieceAnimables.push((t) => {
      if (this.portalVortexMesh) {
        this.portalVortexMesh.rotation.z = t * 0.8;
      }
    });

    this.interactables.push({
      target: {
        kind: 'portal',
        id: `portal-${realm.id}`,
        label: realm.id === 8 ? 'L5 Grand Architect Mastery Gate' : `Mastery Gate → Realm ${realm.id + 1}`,
        subtitle: ready
          ? 'Pass the Mastery Trial (≥80%) to advance!'
          : 'Synchronize all Beacons & complete the Lab first',
        position: realm.portalPosition,
        locked: !ready,
        completed,
      },
      root: group,
      clickMeshes: [outerGate, this.portalVortexMesh, framePillarL, framePillarR],
    });
  }

  private buildShards(realm: RealmData, progress: PlayerProgress) {
    const collectedSet = new Set(progress.collectedShardIds);

    realm.shards.forEach((shard, idx) => {
      const isCollected = collectedSet.has(shard.id);
      const group = new THREE.Group();
      group.position.set(...shard.position);
      group.visible = !isCollected;

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({
          color: '#fde047',
          emissive: '#f59e0b',
          emissiveIntensity: 1.5,
          metalness: 0.3,
          roughness: 0.15,
        })
      );
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.82, 0.04, 8, 24),
        new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.7 })
      );
      halo.rotation.x = Math.PI / 2;

      group.add(crystal, halo);
      this.realmGroup.add(group);

      this.centerpieceAnimables.push((t) => {
        if (!group.visible) return;
        crystal.rotation.y = t * 2.2 + idx;
        crystal.rotation.x = t * 0.9;
        group.position.y = shard.position[1] + Math.sin(t * 2.6 + idx * 1.1) * 0.32;
      });

      this.shards.push({
        shard,
        mesh: group,
        collected: isCollected,
      });
    });
  }

  private buildBillboards(realm: RealmData) {
    realm.billboards.forEach((bb) => {
      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 420;
      const ctx = canvas.getContext('2d')!;

      // Translucent holo panel
      ctx.fillStyle = 'rgba(7, 13, 28, 0.90)';
      this.roundRect(ctx, 10, 10, 748, 400, 24);
      ctx.fill();

      ctx.strokeStyle = bb.accentColor;
      ctx.lineWidth = 6;
      this.roundRect(ctx, 10, 10, 748, 400, 24);
      ctx.stroke();

      // Header bar
      ctx.fillStyle = bb.accentColor;
      ctx.globalAlpha = 0.18;
      ctx.fillRect(16, 16, 736, 76);
      ctx.globalAlpha = 1;

      ctx.fillStyle = bb.accentColor;
      ctx.font = 'bold 34px "Space Grotesk", Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`◈  ${bb.header}`, 40, 66);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 25px "JetBrains Mono", monospace';
      bb.lines.forEach((line, i) => {
        ctx.fillText(line, 40, 146 + i * 62);
      });

      const tex = new THREE.CanvasTexture(canvas);
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(8.2, 4.5),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          side: THREE.DoubleSide,
        })
      );
      panel.position.y = 4.2;

      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.24, 2.1, 8),
        new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.3 })
      );
      post.position.y = 1.05;

      const group = new THREE.Group();
      group.position.set(...bb.position);
      group.rotation.y = bb.rotationY;
      group.add(post, panel);
      this.realmGroup.add(group);
    });
  }

  private buildDataPackets(realm: RealmData) {
    const centerTop = new THREE.Vector3(0, 6.2, -14);
    const targets: THREE.Vector3[] = [
      ...realm.beacons.map((b) => new THREE.Vector3(b.position[0], 2.5, b.position[2])),
      new THREE.Vector3(realm.labPosition[0], 2.5, realm.labPosition[2]),
      new THREE.Vector3(realm.portalPosition[0], 4.3, realm.portalPosition[2]),
    ];

    const packetGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const packetMatA = new THREE.MeshBasicMaterial({ color: realm.theme.accentColor });
    const packetMatB = new THREE.MeshBasicMaterial({ color: realm.theme.secondaryColor });

    targets.forEach((dst, idx) => {
      const mid = centerTop.clone().lerp(dst, 0.5);
      mid.y += 4.5;
      const curve = new THREE.QuadraticBezierCurve3(centerTop, mid, dst);

      // Subtle glowing fiber arc line
      const arcPts = curve.getPoints(24);
      const arcLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(arcPts),
        new THREE.LineBasicMaterial({
          color: idx % 2 === 0 ? realm.theme.primaryColor : realm.theme.secondaryColor,
          transparent: true,
          opacity: 0.24,
        })
      );
      this.realmGroup.add(arcLine);

      // 3 packets per arc
      for (let p = 0; p < 3; p++) {
        const mesh = new THREE.Mesh(packetGeo, p % 2 === 0 ? packetMatA : packetMatB);
        this.realmGroup.add(mesh);
        this.dataPackets.push({
          mesh,
          curve,
          t: (p / 3 + idx * 0.13) % 1,
          speed: 0.22 + (idx % 3) * 0.05,
        });
      }
    });
  }

  private spawnBurst(pos: THREE.Vector3, colorHex: string) {
    const count = 28;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 4.5;
      velocities[i * 3] = Math.cos(ang) * spd;
      velocities[i * 3 + 1] = 2 + Math.random() * 5;
      velocities[i * 3 + 2] = Math.sin(ang) * spd;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: colorHex, size: 0.35, transparent: true, opacity: 1 })
    );
    this.realmGroup.add(points);
    this.bursts.push({ points, velocities, life: 0.85 });
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ==================== INPUT & EVENTS ====================
  private onKeyDown = (e: KeyboardEvent) => {
    if (this.paused) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;
    this.keys.add(code);

    if (code === 'Space' && this.isGrounded) {
      this.playerVelY = 9.5;
      this.isGrounded = false;
      soundEngine.playJump();
    }

    if (code === 'KeyE') {
      const nearby = this.findNearestInteractable(5.6);
      if (nearby) {
        soundEngine.playInteract();
        this.callbacks.onInteractTarget(nearby);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.paused) return;
    this.isDragging = true;
    this.dragMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.paused) return;
    if (this.isDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      if (Math.abs(dx) + Math.abs(dy) > 3) this.dragMoved = true;
      this.camYaw -= dx * 0.0055;
      this.camPitch = Math.max(0.08, Math.min(1.15, this.camPitch + dy * 0.0045));
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.paused) return;
    const wasClick = this.isDragging && !this.dragMoved;
    this.isDragging = false;
    if (!wasClick) return;

    // Raycast click against interactables and shards!
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    // Check interactables
    for (const item of this.interactables) {
      const hits = this.raycaster.intersectObjects(item.clickMeshes, true);
      if (hits.length > 0) {
        const targetPos = new THREE.Vector3(...item.target.position);
        const dist = this.playerPos.distanceTo(targetPos);
        if (dist < 9.5) {
          soundEngine.playInteract();
          this.callbacks.onInteractTarget(item.target);
        } else {
          this.autoWalkTarget = { pos: targetPos, target: item.target };
        }
        return;
      }
    }

    // Check shards
    for (const s of this.shards) {
      if (s.collected) continue;
      const hits = this.raycaster.intersectObject(s.mesh, true);
      if (hits.length > 0) {
        this.autoWalkTarget = { pos: new THREE.Vector3(...s.shard.position) };
        return;
      }
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.paused) return;
    this.camDist = Math.max(5.5, Math.min(19, this.camDist + e.deltaY * 0.008));
  };

  private onResize = () => {
    if (!this.container) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private findNearestInteractable(maxDist: number): InteractiveTarget | null {
    let best: InteractiveTarget | null = null;
    let bestDist = maxDist;
    for (const item of this.interactables) {
      const dx = this.playerPos.x - item.target.position[0];
      const dz = this.playerPos.z - item.target.position[2];
      const d = Math.hypot(dx, dz);
      if (d < bestDist) {
        bestDist = d;
        best = item.target;
      }
    }
    return best;
  }

  // ==================== MAIN ANIMATION LOOP ====================
  private animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    if (!this.paused) {
      this.updatePlayer(dt, t);
      this.updateCamera();
      this.checkShardPickups();
      this.checkNearbyInteractable();
    }

    // Always gently animate world & packets for visual richness
    this.centerpieceAnimables.forEach((fn) => fn(t, dt));
    this.updateDataPackets(dt);
    this.updateDrone(t);
    this.updateBursts(dt);

    this.renderer.render(this.scene, this.camera);
  };

  private updatePlayer(dt: number, t: number) {
    // Keyboard camera rotation for trackpad comfort (Q / Z or [ / ])
    if (this.keys.has('KeyQ') || this.keys.has('BracketLeft')) this.camYaw += 2.1 * dt;
    if (this.keys.has('BracketRight')) this.camYaw -= 2.1 * dt;

    let moveForward = 0;
    let moveRight = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;

    const isManualMoving = moveForward !== 0 || moveRight !== 0;
    if (isManualMoving) this.autoWalkTarget = null;

    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = sprint ? 16.5 : 10.2;

    let vx = 0;
    let vz = 0;

    if (isManualMoving) {
      const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
      const dir = new THREE.Vector3()
        .addScaledVector(forward, moveForward)
        .addScaledVector(right, moveRight)
        .normalize();
      vx = dir.x * speed;
      vz = dir.z * speed;
      this.playerYaw = Math.atan2(dir.x, dir.z);
    } else if (this.autoWalkTarget) {
      const dx = this.autoWalkTarget.pos.x - this.playerPos.x;
      const dz = this.autoWalkTarget.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const stopRadius = this.autoWalkTarget.target ? 3.8 : 0.8;
      if (dist <= stopRadius) {
        const arrivedTarget = this.autoWalkTarget.target;
        this.autoWalkTarget = null;
        if (arrivedTarget) {
          soundEngine.playInteract();
          this.callbacks.onInteractTarget(arrivedTarget);
        }
      } else {
        vx = (dx / dist) * 11.5;
        vz = (dz / dist) * 11.5;
        this.playerYaw = Math.atan2(dx, dz);
      }
    }

    this.playerPos.x += vx * dt;
    this.playerPos.z += vz * dt;

    // Clamp inside circular arena
    const r = Math.hypot(this.playerPos.x, this.playerPos.z);
    if (r > this.ARENA_RADIUS) {
      const scale = this.ARENA_RADIUS / r;
      this.playerPos.x *= scale;
      this.playerPos.z *= scale;
    }

    // Vertical gravity & jump
    if (!this.isGrounded || this.playerVelY !== 0) {
      this.playerVelY -= 25 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
    }

    // Apply transform & limb animation
    this.playerGroup.position.copy(this.playerPos);
    this.playerGroup.rotation.y = this.playerYaw;

    const horizontalSpeed = Math.hypot(vx, vz);
    if (horizontalSpeed > 0.2) {
      this.walkPhase += dt * (sprint ? 14 : 9.5);
      const swing = Math.sin(this.walkPhase) * 0.6;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.7;
      this.rightArm.rotation.x = swing * 0.7;
    } else {
      this.leftLeg.rotation.x *= 0.85;
      this.rightLeg.rotation.x *= 0.85;
      this.leftArm.rotation.x *= 0.85;
      this.rightArm.rotation.x *= 0.85;
    }

    const jetScale = !this.isGrounded || sprint ? 1.55 + Math.sin(t * 25) * 0.25 : 0.65;
    this.jetpackGlow.scale.set(1, jetScale, 1);

    // Throttle minimap callback (~15 fps)
    this.minimapThrottle += dt;
    if (this.minimapThrottle >= 0.065) {
      this.minimapThrottle = 0;
      this.callbacks.onMinimapUpdate({
        playerX: this.playerPos.x,
        playerZ: this.playerPos.z,
        playerYaw: this.camYaw,
      });
    }
  }

  private updateCamera() {
    if (this.firstPerson) {
      const eye = new THREE.Vector3(this.playerPos.x, this.playerPos.y + 2.05, this.playerPos.z);
      this.camera.position.copy(eye);
      const lookDir = new THREE.Vector3(
        -Math.sin(this.camYaw) * Math.cos(this.camPitch * 0.6),
        -Math.sin(this.camPitch - 0.25),
        -Math.cos(this.camYaw) * Math.cos(this.camPitch * 0.6)
      );
      this.camera.lookAt(eye.clone().add(lookDir));
    } else {
      const offsetX = Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      const offsetY = Math.sin(this.camPitch) * this.camDist + 2.2;
      const offsetZ = Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      const desired = new THREE.Vector3(
        this.playerPos.x + offsetX,
        this.playerPos.y + offsetY,
        this.playerPos.z + offsetZ
      );
      this.camera.position.lerp(desired, 0.16);
      this.camera.lookAt(this.playerPos.x, this.playerPos.y + 1.8, this.playerPos.z);
    }
  }

  private updateDrone(t: number) {
    const angle = this.playerYaw - 0.85;
    const targetX = this.playerPos.x + Math.sin(angle) * 1.65;
    const targetZ = this.playerPos.z + Math.cos(angle) * 1.65;
    const targetY = this.playerPos.y + 2.65 + Math.sin(t * 3.1) * 0.22;
    this.droneGroup.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.1);
    this.droneGroup.rotation.y = t * 1.8;

    if (this.dueReviewAlert) {
      const pulse = 0.8 + Math.sin(t * 6) * 0.5;
      this.droneCoreMat.color.set('#fbbf24');
      this.droneCoreMat.emissive.set('#f59e0b');
      this.droneCoreMat.emissiveIntensity = 1.2 + pulse;
    } else {
      this.droneCoreMat.color.set('#22d3ee');
      this.droneCoreMat.emissive.set('#06b6d4');
      this.droneCoreMat.emissiveIntensity = 1.3;
    }
  }

  private updateDataPackets(dt: number) {
    for (const pkt of this.dataPackets) {
      pkt.t = (pkt.t + pkt.speed * dt) % 1;
      pkt.curve.getPoint(pkt.t, pkt.mesh.position);
    }
  }

  private updateBursts(dt: number) {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      const attr = b.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let k = 0; k < attr.count; k++) {
        attr.setXYZ(
          k,
          attr.getX(k) + b.velocities[k * 3] * dt,
          attr.getY(k) + b.velocities[k * 3 + 1] * dt,
          attr.getZ(k) + b.velocities[k * 3 + 2] * dt
        );
        b.velocities[k * 3 + 1] -= 9.8 * dt;
      }
      attr.needsUpdate = true;
      (b.points.material as THREE.PointsMaterial).opacity = Math.max(0, b.life / 0.85);
      if (b.life <= 0) {
        this.realmGroup.remove(b.points);
        b.points.geometry.dispose();
        (b.points.material as THREE.Material).dispose();
        this.bursts.splice(i, 1);
      }
    }
  }

  private checkShardPickups() {
    for (const s of this.shards) {
      if (s.collected) continue;
      const dx = this.playerPos.x - s.shard.position[0];
      const dz = this.playerPos.z - s.shard.position[2];
      if (Math.hypot(dx, dz) < 2.55) {
        s.collected = true;
        s.mesh.visible = false;
        soundEngine.playShardCollect();
        this.spawnBurst(new THREE.Vector3(...s.shard.position), '#fde047');
        this.callbacks.onCollectShard(s.shard);
      }
    }
  }

  private checkNearbyInteractable() {
    const nearby = this.findNearestInteractable(5.6);
    const id = nearby ? nearby.id : null;
    if (id !== this.lastNearbyId) {
      this.lastNearbyId = id;
      this.callbacks.onNearbyTargetChange(nearby);
    }
  }

  public dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);
    this.clearRealmGroup();
    this.renderer.dispose();
    if (dom.parentNode) dom.parentNode.removeChild(dom);
  }
}
