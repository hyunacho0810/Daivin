# React 기초 학습 정리

## 1. 개발 환경 세팅

-   **Node.js 설치**: React 프로젝트 실행을 위해 필수

-   **npm / yarn 사용**: 패키지 설치 및 관리

-   **CRA(Create React App) / Vite** 등을 이용해 프로젝트 초기 세팅

    ``` bash
    npx create-react-app my-app
    cd my-app
    npm start
    ```

-   `npm start` 실행 시 로컬 개발 서버가 열리고, 실시간 변경 사항 반영
    가능

------------------------------------------------------------------------

## 2. Component

-   React의 기본 단위

-   재사용 가능한 UI 블록

-   함수형 컴포넌트를 주로 사용

-   **예시**

    ``` jsx
    function Welcome() {
      return <h1>Hello, React!</h1>;
    }
    export default Welcome;
    ```

------------------------------------------------------------------------

## 3. Props

-   부모 컴포넌트에서 자식 컴포넌트로 데이터를 전달하는 방법

-   읽기 전용(immutable) 데이터

-   **예시**

    ``` jsx
    function Greeting({ name }) {
      return <h2>Hello, {name}!</h2>;
    }

    function App() {
      return (
        <div>
          <Greeting name="햄" />
          <Greeting name="용팔이" />
        </div>
      );
    }
    ```

------------------------------------------------------------------------

## 4. useState

-   React Hook 중 하나

-   컴포넌트 내부에서 상태(state)를 관리할 수 있게 해줌

-   **사용법**

    ``` jsx
    import { useState } from "react";

    function Counter() {
      const [count, setCount] = useState(0);

      return (
        <div>
          <p>현재 카운트: {count}</p>
          <button onClick={() => setCount(count + 1)}>+1</button>
        </div>
      );
    }
    ```

-   `useState`는 배열을 반환하며, 첫 번째 요소는 상태 변수, 두 번째
    요소는 상태를 변경하는 함수

------------------------------------------------------------------------

## 5. 학습 요약

-   **개발 환경 세팅**: Node.js + CRA/Vite
-   **Component**: UI를 구성하는 기본 단위
-   **Props**: 부모 → 자식 데이터 전달, 읽기 전용
-   **useState**: 상태 관리 Hook

> React는 **컴포넌트 단위의 UI 설계**와 **상태 관리**가 핵심이다!
