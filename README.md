# CartãoFácil Desktop 2.3.0

[**Windows 설치 파일 다운로드**](https://github.com/wparkbr/CartaoFacil-Desktop/releases/download/v2.3.0/CartaoFacil-Setup-2.3.0.exe) · [버전별 배포 파일과 SHA-256](https://github.com/wparkbr/CartaoFacil-Desktop/releases) · [Português](#português)

WhatsApp과 PC 카카오톡에서 여러 사람에게 이름이 들어간 메시지를 준비하고, 전송 전에 한 화면에서 검토하는 Windows 앱입니다.

| 메신저 | 연락처 | 문구와 자료 |
| --- | --- | --- |
| WhatsApp | 앱에서 로그인 후 개인 연락처를 읽습니다. | 연락처별 KO·PT 설정에 따라 한국어 또는 포르투갈어 문구와 자료를 고릅니다. |
| 카카오톡 | PC 친구 목록을 문자 인식으로 읽습니다. | 한국어 공통 문구와 자료를 사용합니다. |

## 앱 화면

가상의 독서 모임을 예로 들어 앱의 미리보기 화면을 촬영했습니다. 실제 연락처와 대화는 포함하지 않았습니다.

| 1. WhatsApp에서 선택 | 2. 한국어와 포르투갈어 작성 | 3. 이름과 문구 검토 |
|:---:|:---:|:---:|
| ![WhatsApp 개인 연락처 선택](docs/whatsapp.png) | ![한국어와 포르투갈어 문구 작성](docs/languages.png) | ![개인별 전체 검토](docs/review.png) |

카카오톡에서는 친구를 선택하면 오른쪽에 이름을 넣은 한국어 문구가 보입니다.

![카카오톡 친구 선택과 문구 미리보기](docs/kakao.png)

## 자동 업데이트

**2.2 이하라면 2.3 이상을 한 번 설치하세요.** 이후 앱을 열 때와 실행 중 6시간마다 GitHub의 최신 정식 릴리스를 확인합니다. 업데이트 상태는 오른쪽 위 **⋯ → 업데이트 확인**에서 볼 수 있습니다.

1. 새 버전의 서명과 설치 파일의 SHA-256을 검증합니다. 확인 요청에 명단이나 메시지를 포함하지 않습니다.
2. 준비가 끝나면 창 제목에 알림이 표시됩니다. 작업을 마친 뒤 평소처럼 앱을 닫으세요. 임시 선택과 초안은 종료 전에 정리하고 필요한 명단은 저장하세요.
3. 종료 후 새 버전을 설치합니다. 자동으로 창을 다시 열지 않습니다. 저장한 명단, 설정과 WhatsApp 로그인 폴더는 그대로 둡니다. 다운로드나 검증에 실패하면 설치를 건너뛰고 다음 확인 때 재시도합니다.

처음에는 시작 메뉴의 **CartaoFacil Desktop (Preview)**에서 전송 없이 확인해 보세요.

## 설치와 실행

1. `CartaoFacil-Setup-2.3.0.exe`를 더블클릭하고 설치 안내에서 **확인**을 누릅니다. 현재 사용자에게만 설치합니다. 업데이트 검증용 서명을 사용합니다. Windows 게시자 인증서(Authenticode)는 없어 첫 설치 시 경고가 표시될 수 있습니다.
2. 바탕화면의 **CartaoFacil Desktop**은 일반 모드입니다. 시작 메뉴의 **CartaoFacil Desktop (Preview)**는 앱의 전송 요청을 차단합니다. 모드를 바꿀 때는 기존 창을 먼저 닫으세요. 오른쪽 WhatsApp 웹과 외부 카카오톡 자체의 입력창은 별개로 작동합니다.
3. WhatsApp은 오른쪽에서 QR 코드를 확인하고 휴대폰의 **연결된 기기 → 기기 연결**을 사용하세요. 로그인 정보는 Chrome과 분리됩니다. **개인 연락처 전체 불러오기**가 끝날 때까지 오른쪽 화면을 그대로 두세요.
4. 카카오톡은 로그인된 PC 카카오톡의 친구 탭을 펼쳐 두세요. **PC 카카오톡 친구 가져오기**에서 감지된 친구 수를 대조하고 **자동으로 읽기 → 가져오기**를 누릅니다. 친구 수를 읽지 못하면 직접 입력하세요. 한국어 Windows 문자 인식 기능이 필요합니다. 창 크기와 배율을 유지하세요.
5. **검토 필요** 표시가 있으면 연필 버튼을 눌러 원본 이름을 확인하세요. 동명이인이나 읽지 못한 이름은 특히 주의하세요. **＋ 나와의 채팅**에서 본인 이름과 인사말에 쓸 이름을 확인하세요.
6. 왼쪽 명단 위에서 마우스 휠을 굴리거나 스크롤 막대를 끌어 여러 사람을 체크하세요. 창이 낮으면 검색창과 명단이 함께 움직입니다. WhatsApp에서는 각 이름 옆 **KO** 또는 **PT** 연필 버튼에서 언어를 확인하거나 바꾸세요. 처음 표시되는 언어는 추정값입니다.
7. **나만 보기**는 화면의 검색 필터입니다. 기존 선택은 유지됩니다. 본인만 시험하려면 먼저 **선택 해제**한 뒤 본인 한 명만 선택했는지 확인하세요.

## 한국어와 포르투갈어로 보내기

1. WhatsApp에서 두 언어의 연락처를 함께 체크하고 **언어별 문구**를 선택하세요. 대기자에게 필요한 언어만 표시됩니다. 상단 **문구**에 저장한 인사말은 각 입력칸의 **기본 문구**로 불러옵니다.
2. KO에는 `{nome}님, 안녕하세요!`, PT에는 `Olá, {nome}!`처럼 두 버전을 직접 작성하세요. 이름은 `{nome}`, 호칭은 `{tratamento}`로 넣습니다. 자동 번역하지 않습니다. 사진과 영상의 HTTPS 공유 링크는 두 버전 모두 또는 한쪽에만 넣을 수 있습니다.
3. 미리보기에서 받는 사람을 바꿔 내용을 비교하고 **문구 적용**을 클릭하세요. 대기 중인 사람의 개인 초안을 새 문구로 교체합니다. 아직 전송되지 않습니다.
4. **한 명씩 확인**으로 개인별 문구를 수정하고 한 번에 한 명씩 전송할 수 있습니다. **전체 검토**로 이름, 언어, 최종 문구를 한꺼번에 살펴볼 수도 있습니다.
5. 일반 모드에서는 전체 검토 화면의 확인란을 체크하고 **순차 발송 시작**을 누르면 선택한 순서대로 전송을 요청합니다. 검토가 필요한 이름이나 이전 전송 결과가 불확실한 사람이 있으면 먼저 확인하거나 선택에서 제외하세요. 미리보기 모드에서는 시작 버튼이 표시되지 않습니다.

## 링크와 PC 파일

**링크와 PC 파일**을 열어 자료를 추가하세요. 두 언어를 함께 선택하면 **공통 · 모두에게**, **한국어만**, **포르투갈어만**으로 나뉩니다. 예를 들어 초대 영상은 공통에 넣고 안내문 PDF는 각 언어에 하나씩 넣습니다. 전체 검토에서 각 사람에게 적용된 자료를 확인하세요.

- **링크**는 HTTPS 주소를 한 줄에 하나씩 입력합니다. 받는 사람이 열 수 있는 공유 권한인지 확인하세요. 링크는 문구 끝에 붙으며 순차 발송에 포함됩니다.
- **PC 파일**은 별도 서버에 올리지 않습니다. 파일이 있으면 순차 발송이 차단됩니다. **한 명씩 확인**에서 파일을 복사하고 올바른 채팅방에서 Ctrl+V로 붙여넣으세요. 문구와 파일을 직접 전송한 뒤 **직접 보냈어요 · 다음**을 누릅니다. 파일 복사는 현재 클립보드 내용을 교체합니다.

## 데이터와 주의사항

- 양쪽 모두 공식 메시지 API가 아닌 화면 연동입니다. 앱 업데이트로 연결이 중단될 수 있습니다. 대화를 열면 읽음 상태가 달라질 수 있습니다. 실제 받는 사람과 문구를 비교하고 상대방이 동의한 메시지에만 사용하세요.
- 순차 발송 중에는 메신저 화면을 그대로 두세요. **중지**를 눌러도 이미 요청한 전송은 취소되지 않습니다. 채팅 확인이 실패하거나 결과가 불확실하면 중지하며 자동 재시도하지 않습니다. 다시 시작하기 전에 실제 채팅방을 확인하세요.
- 임시 목록과 개인 초안은 앱 종료 시 사라집니다. WhatsApp에서 저장한 명단과 기본 문구는 이 사용자 계정의 WebView2 로컬 저장소에 남습니다. 카카오톡은 다시 읽어야 합니다.
- Windows 설정의 **설치된 앱 → CartãoFácil Desktop → 제거**로 제거합니다. 로그인과 설정은 `%LOCALAPPDATA%\CartaoFacilDesktop`에 남습니다. 공용 PC라면 먼저 WhatsApp에서 로그아웃하고 필요시 앱을 닫고 해당 데이터 폴더를 별도로 정리하세요.
- WebView2 Runtime과 .NET Framework 4.8이 있는 Windows 10/11 x64가 대상입니다.

## Português

Baixe o [instalador para Windows x64](https://github.com/wparkbr/CartaoFacil-Desktop/releases/latest). A interface está em coreano. Na versão 2.2 ou anterior, instale a nova versão uma vez. A partir da 2.3, o app verifica novas versões ao abrir e a cada seis horas. Depois de conferir a assinatura e o arquivo, instala a atualização quando você fecha o app. O instalador ainda não tem certificado Authenticode.

Abra **CartaoFacil Desktop (Preview)** para testar sem enviar pelo aplicativo. Vincule o WhatsApp pelo QR e confira o idioma de cada contato. Escreva os textos em português e coreano usando `{nome}`. Não há tradução automática. O KakaoTalk usa apenas o texto em coreano.

É possível incluir links HTTPS comuns ou por idioma. Arquivos locais exigem envio manual em cada conversa. Revise os destinatários e use apenas com o consentimento deles. Para trocar de modo, feche a janela e abra o atalho desejado.

## 개발 및 배포

Windows x64, PowerShell 7.4 이상, Node.js 22 이상과 테스트용 Chrome을 사용합니다. 이 저장소만으로 빌드할 수 있습니다. 첫 빌드는 NuGet에서 지정한 WebView2 SDK를 받아 SHA-256을 검증합니다.

```powershell
npm ci --prefix tests --ignore-scripts
.\build.ps1
node --test tests/desktop.test.mjs tests/sequence.test.mjs tests/scroll.test.mjs
node tests/screenshots.mjs
.\tests\update.ps1
```

설치 파일은 `out\Desktop-2.3.0\CartaoFacil-Setup-2.3.0.exe`에 생성됩니다. 테스트는 가상 명단과 모의 전송을 사용합니다. 화면 캡처 스크립트는 외부 연결을 차단하고 예시 데이터만 사용합니다. 업데이트 테스트는 `dist`에 해당 버전의 서명된 배포 파일이 있어야 합니다.

### 배포 담당자

`VERSION`을 올리고 빌드와 UI 테스트를 마친 뒤, 서명 키를 만든 Windows 사용자 계정에서 `.\package.ps1`을 실행하세요. `.\tests\update.ps1`로 확인한 뒤 설치 파일, SHA256SUMS, SHA256SUMS.sig를 함께 커밋하고 일치하는 버전 태그를 푸시합니다. GitHub Actions가 태그와 해시, 서명을 확인합니다. 배포 후 `.\tests\update.ps1 -Live`로 설치 없이 실제 릴리스를 검증할 수 있습니다.

공개 키는 `update-public.pem`에 있습니다. 개인 키는 Windows CNG의 내보내기 금지 키로 이 PC의 서명 계정에만 있습니다. PC를 교체하기 전에 기존 키로 새 공개 키를 포함한 전환 버전을 배포하세요. 기존 키를 잃으면 기존 사용자는 새 설치 파일을 직접 설치해야 합니다.
