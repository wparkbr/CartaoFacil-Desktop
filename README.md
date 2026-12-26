# CartãoFácil Desktop 2.4.1 Beta

[**Windows 베타 설치 파일**](https://github.com/wparkbr/CartaoFacil-Desktop/releases/download/v2.4.1-beta/CartaoFacil-Setup-2.4.1-beta.exe) · [베타 릴리스와 검증 파일](https://github.com/wparkbr/CartaoFacil-Desktop/releases/tag/v2.4.1-beta) · [Português](#português)

소규모 테스트용 Windows 앱입니다. 이름과 호칭을 넣은 문구를 준비하고 받는 사람별로 검토할 수 있습니다. **메신저 로그인, 연락처 자동 수집, 대화방 제어와 자동 전송 기능은 없습니다.** 메시지는 WhatsApp 또는 카카오톡에서 직접 전송합니다.

**개발 및 저작권 © 2026 ATOM SOLUTIONS** · [베타 테스트 라이선스](LICENSE)

테스트와 평가 용도로만 무료입니다. 공식 배포 링크는 공유할 수 있습니다. 무단 재배포, 수정, 판매는 금지합니다. 앱에서 **⋯ → 베타 테스트 라이선스**를 열어 조건을 확인하세요.

## 화면 언어

오른쪽 위에서 **한국어** 또는 **Português (BR)**를 선택합니다. 처음에는 브라우저 환경에서 제공하는 언어가 포르투갈어일 때 포르투갈어로 열리고 그 외에는 한국어로 열립니다. 선택은 이 PC에 저장됩니다. 화면 언어를 바꿔도 연락처별 메시지 언어, 선택 명단, 편집 중인 초안, 첨부 및 복사 상태는 유지됩니다. 문구 자체를 번역하지 않습니다.

## 처음 사용하기

1. WebView2 Runtime과 .NET Framework 4.8이 있는 Windows 10/11 x64에서 설치 파일을 실행하세요. 현재 사용자에게만 설치합니다. 업데이트 검증용 서명이 있으며 Windows 게시자 인증서(Authenticode)는 없습니다.
2. 시작 메뉴의 **CartaoFacil Desktop Beta (Preview)**에서 예시 이름으로 먼저 확인하세요. 앱의 복사 버튼과 완료 처리가 잠겨 있습니다. 일반 모드는 창을 닫은 뒤 **CartaoFacil Desktop Beta**를 실행하세요.
3. 메신저를 선택하고 **이름 입력 · 붙여넣기**에서 한 줄에 한 사람씩 입력하세요. WhatsApp은 스프레드시트의 이름과 언어(KO 또는 PT) 두 열도 지원합니다. 언어를 생략하면 한글 이름은 KO, 그 외는 PT로 추정하므로 확인하세요. 카카오톡은 한국어만 사용합니다.
4. 이름을 체크하고 **선택 명단 저장**을 누르세요. 저장한 명단은 선택이 해제된 상태로 열립니다. 이전 이름을 현재 계정에 연결하지 않습니다. 동명이인은 ‘민수 독서회’처럼 구분해 등록한 뒤 연필 버튼에서 문구에 넣을 이름만 ‘민수’로 바꾸세요.

![WhatsApp 명단과 문구](docs/whatsapp.png)

## 문구와 자료 확인

**언어별 문구** 또는 **공통 문구 작성**에서 `{nome}`와 `{tratamento}`로 이름과 호칭을 넣습니다. 한국어·포르투갈어 문구는 각각 작성합니다. **링크와 PC 파일**에서 공통 자료와 언어별 자료를 구분하세요. HTTPS 링크는 한 줄에 하나씩 입력합니다.

| 한국어와 포르투갈어 | 전체 검토 |
| --- | --- |
| ![두 언어로 작성](docs/languages.png) | ![전체 검토](docs/review.png) |

**한 명씩 확인**에서 메신저의 프로필과 대화를 대조하고 수신 동의와 내용을 확인하세요. 문구를 고치면 확인이 초기화됩니다. 복사한 뒤 해당 채팅방에서 붙여넣고 전송 전에 받는 사람을 다시 확인하세요. 문구와 파일은 각각 복사하고 붙여넣습니다. 다음 복사 시 클립보드가 바뀝니다.

![개인별 확인](docs/personal.png)

실제로 직접 전송한 경우에만 **직접 보냈어요**로 완료를 기록하세요. 이 버튼은 앱 표시만 바꾸며 메신저의 실제 전송 여부는 확인할 수 없습니다.

![카카오톡 한국어 문구](docs/kakao.png)

## 중복 방지와 개인정보

- **기록 · 수신 거부**에서 특정 이름을 제외하세요. 선택된 사람을 제외하면 대기열에서도 빠집니다. 다시 동의를 받은 경우에만 해제하세요.
- 최근 24시간 동안 복사를 시도하거나 직접 완료한 이름에는 추가 확인이 필요합니다. 앱 종료 후에도 유지됩니다. 복사 실패나 중단도 중복 방지를 위해 기록될 수 있습니다. 앱이 보호 기록을 읽거나 쓰지 못하면 복사를 중단합니다.
- 수신 거부와 중복 경고는 같은 메신저 내 이름을 공백과 대소문자 등을 정리해 비교합니다. 다른 별칭이나 다른 기기까지 식별하지 못하며 동명이인이 함께 차단될 수 있습니다. 이 앱은 대화 상대를 인증하거나 계정 제재 방지를 보장하지 않습니다.
- 현재 목록, 선택, 개인 초안과 선택한 파일의 경로는 세션 종료 시 사라집니다. 명시적으로 저장한 명단과 기본 문구, 수신 거부 이름은 Windows 사용자별 WebView2 로컬 저장소에 남습니다. 최근 기록에는 메신저, 이름, 시각과 상태만 보관합니다. 24시간이 지난 기록은 다음 조회 때 정리됩니다.
- 명단이나 문구를 개발자 서버로 보내지 않습니다. 선택한 PC 파일을 업로드하지 않습니다. 복사한 정보는 Windows 클립보드와 그 기록에 남을 수 있습니다. 공용 PC에서 사용을 피하고 테스트 피드백에는 개인정보를 포함하지 마세요.
- **⋯ → 베타의 모든 저장 데이터 삭제**는 두 메신저의 베타 앱 저장 데이터와 수신 거부 내역까지 지웁니다. 필요한 경우 제거 전에 실행하세요. Windows 설정에서 Beta 앱을 제거해도 사용자 데이터가 남습니다.

## 베타 업데이트

기존 정식판과 설치 경로, 로그인과 명단 저장소, 바로가기, 업데이트 채널이 분리됩니다. 앱을 열 때와 실행 중 6시간마다 GitHub의 최근 릴리스 목록에서 `vX.Y.Z-beta` 사전 릴리스만 확인합니다. **⋯ → 업데이트 확인**도 사용할 수 있습니다. 더 높은 버전의 서명과 해시를 검증하고 앱 종료 후 설치합니다. 검증에 실패하면 기존 버전을 유지합니다.

## Português

Aplicativo beta para Windows x64 com interface em português do Brasil e coreano. Instale ao lado da versão estável. Experimente primeiro **CartaoFacil Desktop Beta (Preview)** com nomes fictícios. Não há login no mensageiro, leitura automática de contatos nem disparo de mensagens.

No canto superior direito, escolha **Português (BR)** ou **한국어**. O app lembra a escolha. A troca não traduz o texto das mensagens nem altera o idioma de cada destinatário.

![Lista em português](docs/whatsapp-pt.png)

Em **Adicionar nomes**, cole um nome por linha. Para WhatsApp, a segunda coluna opcional aceita KO ou PT. O KakaoTalk usa apenas coreano. Confira o idioma, o perfil, a conversa e o consentimento antes de copiar. Envie manualmente no próprio mensageiro. O histórico de 24 horas e a lista de recusas usam o nome por aplicativo. Apelidos diferentes podem não coincidir. A versão beta recebe apenas atualizações beta.

![Revisão individual em português](docs/personal-pt.png)

**Desenvolvido por ATOM SOLUTIONS · © 2026 ATOM SOLUTIONS** · [Licença para testes beta](LICENSE)

Uso gratuito apenas para testes e avaliação. Compartilhe os links oficiais. É proibido redistribuir, modificar ou vender sem autorização. Consulte **⋯ → Licença para testes beta**. O instalador não tem assinatura de editor do Windows (Authenticode). O app verifica a assinatura do manifesto e o hash de cada atualização beta antes de instalar ao sair.

## 개발 및 검증

Windows x64, PowerShell 7.4 이상, Node.js 22 이상과 테스트용 Chrome을 사용합니다. 첫 빌드 시 NuGet의 WebView2 SDK 파일 해시를 검증합니다.

```powershell
npm ci --prefix tests --ignore-scripts
.\build.ps1
node --test --test-concurrency=1 tests/desktop.test.mjs tests/locale.test.mjs tests/scroll.test.mjs tests/screenshots.mjs
.\tests\update.ps1
```

UI 테스트와 화면 캡처는 가상 이름과 모의 클립보드를 사용합니다. 외부 요청과 예상하지 않은 네이티브 명령은 테스트 실패로 처리합니다. 업데이트 테스트는 `dist`에 해당 버전의 서명된 배포 파일이 필요합니다.

배포 담당자는 `VERSION`을 올린 뒤 빌드와 UI 테스트를 마치고 기존 서명 계정에서 `.\package.ps1`을 실행하세요. 서명용 개인 키는 Windows CNG에만 있습니다. 검증한 설치 파일과 SHA256SUMS, SHA256SUMS.sig를 함께 커밋한 뒤 `vX.Y.Z-beta` 태그를 게시합니다. 워크플로는 베타 사전 릴리스만 게시합니다. 배포 후 `.\tests\update.ps1 -Live`로 실행 없이 실제 배포본을 검증합니다.
