# BackEnd

## JPA

### 1. Spring Data JPA 소개

Spring Data**`JPA`**:  

Spring 애플리케이션에서 데이터베이스를 쉽게 사용할 수 있도록 도와주는 라이브러리입니다.

- JPA(Java Persistence API)를 기반으로 하며, 반복적인 데이터베이스 접근 코드를 줄이고 객체 지향적인 방식으로 데이터를 처리할 수 있게 해줍니다.

Java Persistent API 에서 나오는 API란, 흔히 우리가 말하는 HTTP 요청을 통해 데이터를 주고받는 REST API의 API와 상당히 유사한 의미로 사용됩니다.
REST API는 클라이언트와 서버가 데이터를 주고받기 위한 통신 인터페이스이고, Java Persisent API는 자바에서 자바 코드를 통해 데이터를 다루기 위한 인터페이스입니다.

인터페이스 : 

- 기능이 약속되어있는 설계도
- 사용자 입장에서는 이 규칙만 이용하면 기능을 편하게 사용할 수 있습니다.
- 대부분의 상세 구현은 이미 선조 개발자들이 잘 만들어 놓았으며, 우리는 이를 인터페이스만 알고 사용하면 됩니다.

+ H2 : 인메모리 데이터베이스 라이브러리

```java
dependencies {
    // Spring Data JPA
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    
    // H2 데이터베이스 드라이버
    runtimeOnly("com.h2database:h2")
 }
```

→ 연결

```java
// main/resources/application.yaml

spring:
  datasource:
    url: jdbc:h2:mem:testdb
    driver-class-name: org.h2.Driver
    username: sa
    password: ""
  jpa:
    hibernate:
      ddl-auto: update
    show-sql: true
  h2:
    console:
      enabled: true
```

### 💡Entity

: Entity 클래스는 DB 테이블과 주로 1대1 관계를 맺는 도메인의 최소 단위

```java
//Post.java 中
...
//3.15
@Table(name = "posts") // 어느 테이블에 매핑할 것인지
@Entity // 이 클래스는 JPA 엔티티임을 의미
public class Post {

    @Id // PK(식별자) 필드 지정
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    //Id를 어떻게 증가시켜 줄지에 대한 전략
    // GenerationType.IDENTITY : DB 컬럼 설정 따라감(ex. MySql 내부 설정)
    private Long id;

    private String content;

    private LocalDateTime createdAt;

    public void updateContent(String content){
        this.content = content;
    }
}
```

### @Entity

### “이 클래스는 JPA 엔티티다”

- **역할**: 해당 클래스를 **영속성 컨텍스트**가 관리하는 엔티티로 표시합니다. JPA/Hibernate가 이 타입을 DB 테이블과 매핑하고, 1차 캐시/더티체킹/지연로딩 같은 기능을 적용할 수 있게 해요.
- **이론 배경**
    - 엔티티는 반드시 **`식별자(PK)`** 를 가져야 합니다.
    - JPA는 엔티티 인스턴스를 영속성 컨텍스트(1차 캐시)에 보관하고, **동일 PK=동일 객체(identity 보장)** 규칙을 유지합니다.
    - 런타임에 프록시를 만들 수 있어야 하므로 **기본 생성자(무인자, 보통 `protected`)** 가 필요합니다.

### @Table

### “어느 테이블에 어떻게 매핑할까”

- **역할**: 매핑할 **테이블명/스키마/인덱스/유니크 제약** 등을 지정.

```java
@Table(
  name = "posts",
  indexes = @Index(name="idx_posts_created_at", columnList="created_at")
)
```

### @Id

### “PK(식별자) 필드”

- **역할**: 엔티티의 **주 키**를 지정. JPA가 객체 동일성/동등성, 연관관계, 캐시 저장 등의 기준으로 사용합니다.
- **이론 배경 & 주의점**
    - **반드시 하나 필요**(복합키는 `@EmbeddedId` or `@IdClass`).
    - 영속 상태에서 PK는 **불변**이어야 합니다(바꾸면 캐시 무너지며 참사).
    - `equals/hashCode`를 **id 기반으로 자동 생성**하지 마세요(비영속 시 `null`이라 문제). 보통 비즈니스 키가 있을 때만 고려하거나, 식별자 제외한 비교를 신중히 설계합니다.

### @GeneratedValue

- **역할**: PK를 **자동 생성**하는 전략 지정.
- **전략 종류와 차이**
    - `IDENTITY`
        - DB의 **AUTO_INCREMENT/IDENTITY 컬럼**을 사용(Insert 시점에 생성).
        - 장점: 설정 간단. 단점: Insert 후에야 키가 나와서 **JDBC 배치/벌크** 최적화가 제한될 수 있음.
    - `SEQUENCE`
        - DB **시퀀스 객체**로 사전에 번호를 뽑습니다(Oracle, PostgreSQL 등).
        - 장점: **배치/벌크에 유리**, Hibernate가 `pooled / pooled-lo` 옵티마이저로 성능 향상 가능.
        
        ```java
        @Id
        @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "post_seq")
        @SequenceGenerator(name="post_seq", sequenceName="post_seq", allocationSize=50)
        private Long id;
        ```
        
    
    - `TABLE`
        - 별도 **키 전용 테이블**로 시퀀스를 에뮬레이션(이식성↑, 성능은 상대적으로↓).
    - `AUTO`
        - **Dialect**(DB 종류)에 따라 JPA 구현체가 적절히 선택.
    - **무엇을 쓸까?**
        - H2/ MySQL 같은 환경: 손쉬운 `IDENTITY` 많이 사용.
        - PostgreSQL/Oracle 등 시퀀스 지원 DB: **`SEQUENCE` + allocationSize(hi/lo)** 로 **대용량 삽입** 성능을 크게 끌어올릴 수 있음.

---

## 💡 application.yaml

### 1. `spring.datasource` (DB 연결 설정)

```yaml
spring:
  datasource:
    url: jdbc:h2:mem:testdb
    driver-class-name: org.h2.Driver
    username: sa
    password: ""
```

- `url: jdbc:h2:mem:testdb`
    
    → **H2 인메모리 DB**를 사용.
    
    - `mem:testdb` = 메모리에 `testdb`라는 이름으로 DB를 생성.
    - 서버 종료 시 데이터가 날아감 (테스트용으로 자주 사용).
    - 만약 `jdbc:h2:~/testdb`라면 파일 기반으로 저장됨 (지속성 있음).
- `driver-class-name: org.h2.Driver`
    
    → H2 DB에 접속하기 위한 드라이버 클래스.
    
- `username: sa` / `password: ""`
    
    → 기본 계정 (H2 기본값). 비밀번호 없음.
    

### 2.  `spring.jpa.hibernate` (JPA/Hibernate 동작 설정)

```yaml
spring:
	jpa:
    hibernate:
      ddl-auto: update
    show-sql: true
```

- `ddl-auto: update`
    
    → **DDL 자동 생성/수정 전략**.
    
    - `create` : 기존 테이블 삭제 후 매번 새로 생성
    - `create-drop` : 앱 종료 시 테이블 삭제
    - `update` : 엔티티 변경사항만 반영 (데이터 유지)
    - `validate` : 엔티티와 테이블이 맞는지만 검증 (수정 X)
    - `none` : 아무 작업도 안 함
- `show-sql: true`
    
    → 실행되는 SQL 쿼리를 콘솔에 출력.
    
    (예: `insert into posts (content, created_at, id) values (?, ?, ?)`)
    

### 3. `spring.h2.console` (웹 콘솔 설정)

```yaml
spring:
	h2:
    console:
      enabled: true
```

`enabled: true` → H2 DB 웹 콘솔 활성화.

- 보통 `http://localhost:8080/h2-console` 주소로 접속.
- JDBC URL: `jdbc:h2:mem:testdb` 입력 → DB 조회 가능.
- 여기서 `posts` 테이블이나 데이터 확인 가능.

---

### 5. 컨트롤러에서 PostRepository 직접 사용하기

**💡 의존성 주입** 

: PostController에서 PostRepository 인터페이스를 사용하고 있는데 거기서 사용할 구현 클래스를 외부에서 의존성 주입 

→ 어느 구현체를 선택할 것인지 결정(PostRepository가 구현된 부분은 두 군데 JpaPostRepository or InMemoryPostRepository)

```java
@Configuration
public class RepositoryConfig {
    @Bean
    public PostRepository postRepository(JpaPostRepository jpaPostRepository){
        return jpaPostRepository;
    }
}
```

❗구현체가 한개만 있을 경우 Config 필요 X(자동으로 주입되기 때문)

---

- 우리가 `JpaRepository<Post, Long>`를 상속하면 `save`, `findAll`, `findById`, `deleteById` 등을 **자동으로 주입**받습니다.
- 입력/출력은 `Post` 엔티티 기준으로 자동 처리.
    - `save(Post)` → DB insert/update 후 `Post` 반환
    - `findById(Long)` → `Optional<Post>`
    - `findAll()` → `List<Post>`
    - `deleteById(Long)` → `void`

즉, 메서드 시그니처만 맞게 작성하면 JPA가 알아서 구현체를 매핑해줍니다.

### CRUD & 조회 기본

- 저장/업데이트
    - `save(entity: T): T` — 새 엔티티면 `persist`, 기존이면 `merge`
    - `saveAll(entities: Iterable<T>): List<T>`
- 단건/전체 조회
    - `findById(id: ID): Optional<T>`
    - `findAll(): List<T>`
    - `findAllById(ids: Iterable<ID>): List<T>`
- 존재/개수
    - `existsById(id: ID): boolean`
    - `count(): long`
- 삭제
    - `deleteById(id: ID): void`
    - `delete(entity: T): void`
    - `deleteAll(entities: Iterable<T>): void`
    - `deleteAll(): void`
    - `deleteAllInBatch(): void` — **배치 삭제(어떤 상황에서 성능↑)**
        
        *(과거 `deleteInBatch`는 deprecated → `deleteAllInBatch` 권장)*
        

### 페이징 & 정렬 (PagingAndSortingRepository)

- `findAll(pageable: Pageable): Page<T>` — **가장 많이 쓰는 페이징 패턴**
- `findAll(sort: Sort): List<T>`

```java
PageRequest pr = PageRequest.of(page, size, Sort.by("id").descending());
Page<Post> pageResult = postRepository.findAll(pr);
List<Post> content = pageResult.getContent();
```

---

### 1. Pageable (인터페이스)

- *“페이징 정보를 담는 객체”**를 추상화한 인터페이스.
- 어떤 페이지를 가져올지(page 번호), 한 페이지 크기(size), 정렬 조건(sort) 같은 정보를 담습니다.
- 핵심 역할: `findAll(Pageable pageable)` 같은 메서드에 넘겨서 DB 조회 시 `limit`, `offset`, `order by` 구문으로 변환되도록 함.

### 주요 메서드

```java
int getPageNumber();  // 현재 페이지 번호(0부터 시작)
int getPageSize();    // 한 페이지 크기
long getOffset();     // 몇 번째 row부터 시작할지(offset)
Sort getSort();       // 정렬 조건
```

### 2. PageRequest (구현체)

- `Pageable` 인터페이스의 가장 많이 쓰이는 **구현체**.
- 보통 정적 팩토리 메서드 `PageRequest.of()`로 객체를 생성합니다.
- 내부적으로는 `page * size`로 offset 계산하고, 정렬 정보도 같이 들고 있습니다.

### 생성 방법

```java
Pageable pageable = PageRequest.of(page, size); 
// 정렬 없이 단순 페이징

Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
// id 컬럼 기준 내림차순 정렬
```

### 3. 동작 예시 (SQL 변환)

ex) 

```java
Pageable pageable = PageRequest.of(1, 3, Sort.by("id").descending());
postRepository.findAll(pageable);
```

- 의미:
    - `page = 1` → 두 번째 페이지 (0부터 시작)
    - `size = 3` → 한 페이지당 3개씩
    - `Sort.by("id").descending()` → `id` 기준 내림차순
- 변환되는 SQL (H2 기준):

```sql
select * from post
order by id desc
limit 3 offset 3;
```

👉 0번 페이지(offset=0)에는 id 큰 순서 3개,

👉 1번 페이지(offset=3)에는 다음 3개.

## Docker

### - docker-compose.yml

```yaml
services:
  springboot-twitter:
    container_name: springboot-twitter
    image: springboot-twitter:latest
    ports:
      -  "8080:8080"
    environment:
    - SPRING_DATASOURCE_URL=jdbc:mysql://mysql-twitter:3306/twitterdb
    - SPRING_DATASOURCE_USERNAME=dev
    - SPRING_DATASOURCE_PASSWORD=dev123

    networks:
      - twitter-network
#      맨 밑에서 동일하게 사용할 networks를 정의
    depends_on:
      - mysql-twitter

  mysql-twitter:
#    위 환경 변수(environment) 중 SPRING_DATASOURCE_URL 내 포트 번호(:3306) 앞 이름과 동일하게
    container_name: mysql-twitter
    image: mysql:9.3
    environment:
      MYSQL_ROOT_PASSWORD: root123
      MYSQL_DATABASE: twitterdb
      MYSQL_USER: dev
      MYSQL_PASSWORD: dev123
    ports:
      - "3306:3306"
    networks:
      - twitter-network

networks:
  twitter-network:
    driver: bridge
```

### 최상단 블록

### `services:`

- 여러 컨테이너(서비스)를 한 번에 정의·관리하는 영역입니다. 여기서는 `springboot-twitter`(앱)와 `mysql-twitter`(DB) 두 개가 있음.

### `networks:`

- 서비스들이 붙을 가상 네트워크 정의. 같은 네트워크에 있으면 **서비스명으로 서로 접근** 가능(내부 DNS 제공).

```yaml
driver: bridge
```

→ 단일 호스트에서 가장 일반적인 **브리지 네트워크**

: 이 네트워크에 속한 컨테이너끼리는 **서비스명**으로 서로 접근가능합니다.

---

### **서비스 1: `springboot-twitter`**

```yaml
springboot-twitter:
  container_name: springboot-twitter
  image: springboot-twitter:latest
  ports:
    - "8080:8080"
  environment:
    - SPRING_DATASOURCE_URL=jdbc:mysql://mysql-twitter:3306/twitterdb
    - SPRING_DATASOURCE_USERNAME=dev
    - SPRING_DATASOURCE_PASSWORD=dev123
  networks:
    - twitter-network
  depends_on:
    - mysql-twitter
```

- `container_name: springboot-twitter`
    
    컨테이너 표시 이름을 고정합니다. (스케일링에는 불리하므로 필요할 때만 사용)
    
- `image: springboot-twitter:latest`
    
    이 이름(태그)의 **이미지**를 실행합니다. 
    
- `ports: "8080:8080"`
    
    **호스트:컨테이너** 포트 매핑. 브라우저에서 `http://localhost:8080`으로 접근 가능.
    
- `environment:`
    
    컨테이너에 환경변수 주입. Spring Boot는 이를 **프로퍼티로 인식**합니다(대시→점 치환).
    
    - `SPRING_DATASOURCE_URL=jdbc:mysql://mysql-twitter:3306/twitterdb`
        
        DB 접속 URL. **호스트가 `mysql-twitter`** 인 이유는, 같은 네트워크 내에서 **서비스명=호스트명** 으로 접근하기 때문입니다.
        
    - `SPRING_DATASOURCE_USERNAME=dev`, `SPRING_DATASOURCE_PASSWORD=dev123`
        
        DB 사용자/비밀번호.
        
    
    > 참고: 환경변수는 application.yml보다 우선 적용됩니다.
    > 
- `networks: - twitter-network`
    
    아래에서 정의한 네트워크에 이 컨테이너를 연결.
    
- `depends_on: - mysql-twitter`
    
    `mysql-twitter` 서비스를 **먼저 시작**하도록 순서를 보장합니다.
    

---

### **서비스 2: `mysql-twitter`**

```yaml
mysql-twitter:
  container_name: mysql-twitter
  image: mysql:9.3
  environment:
    MYSQL_ROOT_PASSWORD: root123
    MYSQL_DATABASE: twitterdb
    MYSQL_USER: dev
    MYSQL_PASSWORD: dev123
  ports:
    - "3306:3306"
  networks:
    - twitter-network
```

- `container_name: mysql-twitter`
    
    DB 컨테이너 이름 고정. (내부 DNS에서도 보통 **서비스명**이 호스트로 쓰이므로, container_name은 표시용에 가깝습니다)
    
- `image: mysql:9.3`
- `environment:`
    
    MySQL 엔트리포인트가 **초기화 시점**에 사용하는 설정들입니다.
    
    - `MYSQL_ROOT_PASSWORD` : root 계정 비밀번호(필수).
    - `MYSQL_DATABASE` : **최초 실행 시** 자동 생성할 DB 이름.
    - `MYSQL_USER`, `MYSQL_PASSWORD` : **최초 실행 시** 함께 만들어줄 일반 사용자/비밀번호.
    
    > 중요: 이 값들은 **데이터 디렉터리가 비어 있을 때(첫 실행)**만 반영됩니다. 이미 볼륨/데이터가 있으면 바꿔도 재생성되지 않아요.
    > 
- `ports: "3306:3306"`
    
    호스트에서 MySQL 클라이언트로 접속할 필요가 있을 때 노출.
    
    내부 통신만 필요하면 생략 가능(앱은 네트워크 내부로 `mysql-twitter:3306`에 붙으면 됩니다).
    
- `networks: - twitter-network`
    
    앱과 같은 네트워크에 붙여 내부 통신 가능.