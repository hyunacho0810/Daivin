# React 학습 노트

## 1. 프로젝트 생성 및 초기 설정

### 프로젝트 생성
```bash
$ npx create-react-app voca
cd voca
npm start
```

### 파일 구조 이해
- `src/App.js`가 Vue의 `App.vue`와 같은 역할
- `index.js`에서 최상위 App 컴포넌트 하나만 렌더링

### 불필요한 파일 삭제
- `src/App.test.js` 삭제
- `index.js`에서 아래 부분 삭제:
```jsx
import reportWebVitals from './reportWebVitals';
// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
```
- `reportWebVitals.js` 파일 삭제

### HMR (Hot Module Replacement)
App.js에서 수정을 하면 브라우저에 바로 반영됩니다.

## 2. 컴포넌트 기초

### App 컴포넌트 구조
```jsx
import './App.css';

function App() {
  return (
    <div className="App">
      {/* JSX 형식 */}
    </div>
  );
}

export default App;
```

**중요한 규칙:**
- 모든 컴포넌트명은 **대문자**로 시작
- 함수형으로 작성하고 `export default`로 내보내기

### 변수 사용하기
```jsx
import './App.css';

function App() {
  const name = "Tom";
  const naver = {
    name: '네이버',
    url: 'https://naver.com'
  };

  return (
    <div className="App">
      <h1 style={{
        color: '#f0f',
        backgroundColor: "green",
      }}>
        Hello {name},
      </h1>
      <a href={naver.url}>{naver.name}</a>
    </div>
  );
}

export default App;
```

## 3. 컴포넌트 생성과 사용

### 개별 컴포넌트 만들기
`src/component/Hello.js`:
```jsx
const Hello = function() {
    return <p>Hello</p>;
}

export default Hello;
```

### 컴포넌트 불러와서 사용하기
```jsx
import Hello from './component/Hello';

function App() {
  return (
    <div className="App">
      <Hello />  {/* 호출만 하는 경우 */}
      <Hello></Hello>  {/* 값이나 함수를 넣어줄 경우 */}
    </div>
  );
}
```

### 컴포넌트 내부에서 컴포넌트 사용
**중요:** JSX는 하나의 태그만 반환할 수 있으므로 반드시 div로 감싸줘야 합니다.

```jsx
import World from "./World";

const Hello = function() {
    return (
        <div>
            <h1>Hello</h1>
            <World />
        </div>
    );
}

export default Hello;
```

## 4. CSS 스타일링

### 1. Inline 방식
객체 형태로 작성해야 합니다.
```jsx
<h1 style={{
    color: 'red',
    borderRight: '2px solid #000',
    marginBottom: '30px',
    opacity: 1,
}}>Hello</h1>
```

### 2. CSS 파일 사용
- `index.css`: 프로젝트 전반에 적용
- `app.css`: App.js에 적용

### 3. CSS Module 사용
`Hello.module.css`:
```css
.box {
    width: 200px;
    height: 50px;
    background-color: blue;
}
```

컴포넌트에서 사용:
```jsx
import styles from "./Hello.module.css";

const Hello = function() {
    return (
        <div className={styles.box}>
            Hello               
        </div>
    );
}
```

## 5. 이벤트 핸들링

```jsx
const Hello = function() {
    function showName() {
        console.log('Mike');
    }
    
    function showAge(age) {
        console.log(age);
    }
    
    function showText(e) {
        console.log(e.target.value);
    }
    
    return (
        <div>
            <h1>Hello</h1>
            <button onClick={showName}>Show name</button>
            <button onClick={() => showAge(10)}>Show age</button>
            <input type='text' onChange={showText} />
        </div>
    );
}
```

## 6. State 관리

### State란?
컴포넌트가 가지고 있는 속성값으로, 이 값이 변하면 자동으로 UI가 업데이트됩니다.

### 일반 변수의 한계
```jsx
const Hello = function() {
    let name = 'Mike';

    function changeName() {
        name = name === 'Mike' ? 'Jane' : 'Mike';
        // 값은 바뀌지만 DOM 업데이트가 안됨
    }
    
    return (
        <div>
            <h2>{name}</h2>
            <button onClick={changeName}>Change</button>
        </div>
    );
}
```

### useState Hook 사용
```jsx
import { useState } from "react";

const Hello = function() {
    const [name, setName] = useState('Mike');

    function changeName() {
        const newName = name === 'Mike' ? 'Jane' : 'Mike';
        setName(newName); // React가 화면을 다시 렌더링
    }
    
    return (
        <div>
            <h2>{name}</h2>
            <button onClick={changeName}>Change</button>
        </div>
    );
}
```

**useState 구조:**
- `name`: 현재 상태값 (state)
- `setName`: 상태를 변경하는 함수
- `useState('Mike')`: 초기값 설정

## 7. Props (속성값)

### Props 전달하기
```jsx
// App.js
function App() {
  return (
    <div className="App">
      <Hello age={10} />
      <Hello age={20} />
      <Hello age={30} />
    </div>
  );
}
```

### Props 받아서 사용하기
```jsx
// Hello.js
const Hello = function(props) {
    console.log(props); // {age: 10}
    
    return (
        <div>
            <h2>{props.age}세</h2>
        </div>
    );
}

// 또는 구조분해할당 사용
const Hello = function({age}) {
    return (
        <div>
            <h2>{age}세</h2>
        </div>
    );
}
```

### Props와 State 함께 사용
```jsx
const Hello = function({age}) {
    const [name, setName] = useState('Mike');
    const msg = age > 19 ? "성인입니다." : "미성년자입니다.";

    function changeName() {
        const newName = name === 'Mike' ? 'Jane' : 'Mike';
        setName(newName);
    }
    
    return (
        <div>
            <h2>{name}({age})세 : {msg}</h2>
            <UserName name={name} />
            <button onClick={changeName}>Change</button>
        </div>
    );
}
```

**중요한 규칙:**
- 넘겨받은 props는 컴포넌트 내부에서 변경할 수 없음
- 값을 변경하려면 새로운 state를 만들어야 함

## 8. TypeScript와 React

### 프로젝트 생성
```bash
npx create-react-app my-app --template typescript
cd my-app
npm start 
```

### VS Code 확장 프로그램
- "ES7+ React/Redux/React-Native snippets" (dsznajder)
- Prettier
- Auto Rename Tag

### tsconfig.json 설정
```json
{
  "compilerOptions": {
    "target": "es6",
    "lib": [
      "dom",
      "dom.iterable", 
      "esnext",
      "es6"
    ],
    // ... 기타 설정
  }
}
```

### 타입 정의하기
`src/model/restaurant.ts`:
```typescript
export type Restaurant = {
    name: string;
    category: string;
    address: Address;
    menu: Menu[]
}

export type Address = {
    city: string;
    detail: string;
    zipcode: number;
}

export type Menu = {
    name: string;
    price: number;
    category: string;
}
```

### 컴포넌트에서 타입 사용
```typescript
// App.tsx
import { Restaurant } from './model/restaurant';

const data: Restaurant = {
  name: '누나네 식당',
  category: 'western',
  address: {
    city: 'incheon',
    detail: 'somewhere',
    zipcode: 123456
  },
  menu: [
    {name: 'rose pasta', price: 2000, category: 'PASTA'},
    {name: 'garlic steak', price: 3000, category: 'meat'}
  ]
}

const App: React.FC = () => {
  const [myRestaurant, setMyRestaurant] = useState<Restaurant>(data);
  
  return (
    <div className="App">
      <Store info={myRestaurant} />
    </div>
  );
}
```

### Props 타입 지정
```typescript
// Store.tsx
import { Restaurant } from './model/restaurant';

interface OwnProps {
    info: Restaurant;
}

const Store: React.FC<OwnProps> = ({info}) => {
  return (
    <div>{info.name}</div>
  );
}
```

### 템플릿 자동 생성
**rafce** + Tab = React 함수형 컴포넌트 템플릿 자동 생성

## 9. React Router

### 설치
```bash
npm install react-router-dom
```

### 기본 설정
```jsx
import {BrowserRouter, Route, Routes} from "react-router-dom";

function App() {
  return (
    <BrowserRouter>
      <div className="App">
        <Header />
        <Routes>
          <Route exact path='/' element={<DayList />} />
          <Route path='/day/:day' element={<Day />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
```

### Link 사용
```jsx
import {Link} from "react-router-dom";

export default function Header() {
    return (
        <div className="header">
            <h1>
                <Link to='/'>토익 영단어(고급)</Link>
            </h1>
            <div className='menu'>
                <a href='#x' className="link">단어 추가</a>
                <a href="#x" className="link">Day 추가</a>
            </div>
        </div>
    );
}
```

### URL 파라미터 사용
```jsx
import {useParams} from 'react-router-dom';

export default function Day() {
    const { day } = useParams();
    const wordList = dummy.words.filter(word => word.day === Number(day));

    return (
        <table>
            <tbody>
                {wordList.map(word => (
                    <tr key={word.id}>
                        <td>{word.eng}</td>
                        <td>{word.kor}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
```

### 동적 링크 생성
```jsx
export default function DayList() {
    return (
        <ul className="list_day">
            {dummy.days.map(day => (
                <li key={day.id}>
                    <Link to={`/day/${day.day}`}>
                        Day {day.day}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
```

## 10. React vs Vue 비교

### 상태 관리
**React:** Context API, Redux, Zustand, Recoil
**Vue:** Vuex, Pinia

### 라우팅
**React:** React Router
**Vue:** Vue Router

### 컴포넌트 구조
**React:** JSX 문법, 함수형/클래스형 컴포넌트
**Vue:** 템플릿 기반, SFC(Single File Component)

---

## 핵심 개념 요약

1. **컴포넌트**: 재사용 가능한 UI 단위
2. **JSX**: JavaScript XML, React의 템플릿 문법
3. **Props**: 부모에서 자식으로 전달하는 읽기 전용 데이터
4. **State**: 컴포넌트 내부에서 관리하는 변경 가능한 데이터
5. **Hook**: 함수형 컴포넌트에서 상태와 생명주기 관리
6. **이벤트 핸들링**: 사용자 상호작용 처리
7. **조건부 렌더링**: 상태에 따른 UI 변경
8. **리스트 렌더링**: 배열 데이터를 UI로 표현